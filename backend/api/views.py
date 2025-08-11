from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import GeneralUser, Dataset, MLModel
from django.contrib.auth.hashers import make_password, check_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from django.utils.decorators import method_decorator
from pathlib import Path
from django.conf import settings
import os
from django.core.files.storage import default_storage

# Email sending
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.shortcuts import render, redirect

def send_verification_email(user):
    """
    Sends a verification email to a newly registered user.

    The email contains a unique link that includes the user's verification token.
    This link is used to verify and activate the user's account.

    Parameters
    ----------
    user : GeneralUser
        The user object containing email and verification token information.
    """
    
    verification_link = f'http://192.168.64.112/api/verify-email/{user.verification_token}/'

    subject = 'Email Verification'
    message = render_to_string('verification_email.html', {
        'user': user,
        'verification_link': verification_link,
    })
    send_mail(
        subject,
        '',
        'raiymbekproject@gmail.com',
        [user.email],
        fail_silently=False,
        html_message=message,
    )

def send_password_email(user):
    """
    Sends a password reset email to the user.

    The email includes a link containing the user's verification token,
    which allows them to reset their password securely.

    Parameters
    ----------
    user : GeneralUser
        The user object containing email and verification token information.
    """
    
    password_change_link = f'http://192.168.64.112/reset-password/{user.verification_token}/'

    subject = 'Reset Password'
    message = render_to_string('forgot_password_email.html', {
        'user': user,
        'password_change_link': password_change_link,
    })
    send_mail(
        subject,
        '',
        'raiymbekproject@gmail.com',
        [user.email],
        fail_silently=False,
        html_message=message,
    )

@api_view(['POST'])
def register_general_user(request):
    """
    Registers a new user and sends an email verification link.

    This view performs input validation, checks for uniqueness of username and email,
    validates the password, hashes it, creates a user in the database (initially inactive),
    and sends a verification email to the provided address.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing username, email, and password.

    """
    
    username = request.data.get('username')
    email = request.data.get('email')
    password = request.data.get('password')

    if not username or not email or not password:
        return Response({'error': 'All fields are required'}, status=400)

    if GeneralUser.objects.filter(username=username).exists():
        return Response({'error': 'Username already exists'}, status=400)
    
    if GeneralUser.objects.filter(email=email).exists():
        return Response({'error': 'Email already exists'}, status=400)

    # Validate the password
    try:
        validate_password(password)
    except ValidationError as e:
        return Response({'error': e.messages[0]}, status=400)

    # Creating the user but marking as inactive until email is verified
    user = GeneralUser.objects.create(
        username=username,
        email=email,
        password=make_password(password),
        is_active=False,
    )

    send_verification_email(user)

    return Response({'message': 'User created successfully! Please check your email to verify your account.'}, status=200)

@api_view(['GET'])
def verify_email(request, token):
    """
    Verifies a user's email address using a unique verification token.

    This view activates the user account if the token is valid and not already verified.
    If the token is invalid or expired, an error is returned.
    On success, the user is redirected to the login page with a query flag.

    Parameters
    ----------
    request : Request
        The HTTP GET request.
    token : UUID
        The unique verification token associated with the user.
    """
    
    try:
        user = GeneralUser.objects.get(verification_token=token)
        if user.is_active:
            return redirect('http://192.168.64.112/login?verified=true')
        user.is_active = True
        user.save()
        # Redirect to a success page or render a template
        return redirect('http://192.168.64.112/login?verified=true')
    except GeneralUser.MultipleObjectsReturned:
        # Handle the case where multiple users are found with the same token
        return Response({'message': 'Multiple users found with this token'}, status=400)
    except GeneralUser.DoesNotExist:
        return Response({'message': 'Invalid or expired token'}, status=400)
    return render(request, 'verify_email.html', {'token': token, 'user': user})

# Login
@api_view(['POST'])
def login_user(request):
    """
    Authenticates a user using email and password, and returns JWT tokens on success.

    This view:
    - Retrieves the user by email.
    - Checks the provided password against the stored hash.
    - Returns an access and refresh token pair on success.
    - Returns an error if credentials are invalid.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing 'email' and 'password' fields.
    """
    
    email = request.data.get('email')
    password = request.data.get('password')

    try:
        user = GeneralUser.objects.get(email=email)
    except GeneralUser.DoesNotExist:
        return Response({'error': 'Incorrect email or password.'}, status=400)
    
    # Email can be forwarded too late or even not because we fon't have our domain and using googles email address
    # It can cause errors (google can block it)
    # We just commented this part, for easly accessing
    #if not user.is_active:
    #    return Response({'error': 'Please verify your email before logging in.'}, status=400)

    if check_password(password, user.password):
        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        refresh_token = str(refresh)

        return Response({
            'access_token': access_token,
            'refresh_token': refresh_token,
            'message': 'Login successful'
        })
    else:
        return Response({'error': 'Invalid credentials'}, status=400)

@api_view(['POST'])
def forgot_password(request):
    """
    Initiates a password reset process for a user identified by email.

    This view:
    - Accepts an email address.
    - Looks up the corresponding user.
    - Sends a password reset email with a verification token if the user exists.
    - Returns an error message if no user is found.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing the 'email' field.
    """
    
    email = request.data.get('email')
    try:
        user = GeneralUser.objects.get(email=email)
        send_password_email(user)
        return Response({'message': 'Email sended. Check your mailbox'}, status=200)
    except GeneralUser.DoesNotExist:
        return Response({'message': 'User with this email does not exists'}, status=400)

@api_view(['POST'])
def reset_password(request, token):
    """
    Resets a user's password using a verification token.

    This view:
    - Accepts a new password and confirmation.
    - Validates password strength and match.
    - Finds the user by the verification token.
    - Hashes and updates the user's password if everything is valid.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing 'password' and 'confirm_password'.
    token : UUID
        The verification token tied to the user for password reset.
    """
    
    password = request.data.get('password', '')
    confirm_password = request.data.get('confirm_password', '')

    if not password or not confirm_password:
        return Response({'error': 'Password and confirm password are required.'}, status=400)
    if password != confirm_password:
        return Response({'error': 'Passwords do not match.'}, status=400)

    try:
        validate_password(password)
    except ValidationError as e:
        return Response({'error': e.messages[0]}, status=400)
    try:
        user = GeneralUser.objects.get(verification_token=token)
    except GeneralUser.DoesNotExist:
        return Response({'error': 'Invalid or expired token.'}, status=404)

    user.password = make_password(password)
    user.save()
    return Response({'message': 'Password changed'}, status=201)

def get_user_from_token(request):
    """
    Extracts and returns a user from a JWT access token in the request headers.

    This helper function:
    - Retrieves the token from the 'token' header.
    - Decodes the token to extract the user ID.
    - Returns the corresponding user if the token is valid.
    - Returns None if the token is missing, invalid, or the user doesn't exist.

    Parameters
    ----------
    request : Request
        The HTTP request containing the JWT token in headers.
    """
    
    token_str = request.headers.get('token')
    if not token_str:
        return None
    try:
        access_token = AccessToken(token_str)
        user_id = access_token['user_id']
        user = GeneralUser.objects.get(id=user_id)
        return user
    except Exception:
        return None

@api_view(['GET'])
def auth_check(request):
    """
    Verifies the validity of a user's authentication token.

    This endpoint is typically used by clients to confirm that the current token is valid
    and that the user session is authenticated.

    Parameters
    ----------
    request : Request
        The HTTP GET request with the token in the headers.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    return Response({'message': 'Token valid, file exists.'}, status=200)

@api_view(['GET'])
def user_info(request):
    """
    Returns profile information for the currently authenticated user.

    This view:
    - Validates the token from request headers.
    - Returns basic user profile details (username, name, email, profile image).

    Parameters
    ----------
    request : Request
        The HTTP GET request containing the authentication token.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)
    
    user_data = {
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
        'profile_image': user.profile_image
    }

    return Response(user_data, status=200)

@api_view(['POST'])
def update_password(request):
    """
    Updates the password of the currently authenticated user.

    This view:
    - Authenticates the user via token.
    - Validates the new password and its confirmation.
    - Applies Django's password strength validation.
    - Hashes and saves the new password if valid.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing 'new_password' and 'confirm_password'.

    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    new_password = request.data.get('new_password', '')
    confirm_password = request.data.get('confirm_password', '')

    if not new_password or not confirm_password:
        return Response({'error': 'New password and confirmation are required.'}, status=400)

    if new_password != confirm_password:
        return Response({'error': 'New password and confirmation do not match.'}, status=400)

    try:
        validate_password(new_password)
    except ValidationError as e:
        return Response({'error': e.messages[0]}, status=400)

    user.password = make_password(new_password)
    user.save()

    return Response({'message': 'Password updated successfully.'}, status=200)

@api_view(['POST'])
def upload_profile_image(request):
    """
    Uploads a new profile image for the authenticated user.

    This view:
    - Validates the user's token.
    - Accepts a file under the 'profile_image' key.
    - Ensures the file has a supported image extension.
    - Deletes any previously stored profile images for the user.
    - Saves the new image and updates the user's profile image path.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing the profile image file.
    """
    
    IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff', 'svg', 'webp']
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    image_file = request.FILES.get('profile_image')
    if not image_file:
        return Response({'error': 'No image file provided.'}, status=400)

    ext = image_file.name.split('.')[-1].lower()
    if ext not in IMAGE_FILE_EXTENSIONS:
        return Response({'error': f'Unsupported file extension: .{ext}'}, status=400)

    folder_path = 'profileImages'
    filename = f"{user.username}.{ext}"
    relative_file_path = os.path.join(folder_path, filename)

    absolute_folder_path = os.path.join(settings.MEDIA_ROOT, folder_path)
    os.makedirs(absolute_folder_path, exist_ok=True)

    try:
        for extension in IMAGE_FILE_EXTENSIONS:
            old_file = os.path.join(folder_path, f"{user.username}.{extension}")
            if default_storage.exists(old_file):
                default_storage.delete(old_file)

        default_storage.save(relative_file_path, image_file)
    except Exception as e:
        print(f"File saving error: {str(e)}")
        return Response({'error': 'Failed to save image file.'}, status=500)

    relative_file_path = settings.MEDIA_URL + relative_file_path.replace('\\', '/')
    user.profile_image = relative_file_path
    user.save()

    return Response({
        'message': 'Profile image uploaded successfully.',
        'profile_image': user.profile_image
    }, status=200)


@api_view(['PATCH'])
def update_user(request):
    """
    Updates the user's profile information including username, first name, and last name.

    This view:
    - Authenticates the user using a token.
    - Checks for username uniqueness before applying changes.
    - Renames the user's profile image file if the username changes.
    - Updates user fields and saves the modified user object.

    Parameters
    ----------
    request : Request
        The HTTP PATCH request containing optional 'username', 'first_name', and 'last_name' fields.

    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    data = request.data
    new_username = data.get('username', '').strip()
    new_first_name = data.get('first_name', '').strip()
    new_last_name = data.get('last_name', '').strip()

    if new_username != user.username:
        if GeneralUser.objects.filter(username=new_username).exists():
            return Response({'error': 'Username already exists.'}, status=400)

        profile_dir_relative = 'profileImages'
        profile_dir_absolute = os.path.join(settings.MEDIA_ROOT, profile_dir_relative)

        old_files = [f for f in os.listdir(profile_dir_absolute) if f.startswith(user.username + ".")]
        for old_file in old_files:
            old_absolute_path = os.path.join(profile_dir_absolute, old_file)
            file_ext = os.path.splitext(old_file)[1]
            new_filename = f"{new_username}{file_ext}"
            new_absolute_path = os.path.join(profile_dir_absolute, new_filename)

            try:
                os.rename(old_absolute_path, new_absolute_path)
            except Exception as e:
                return Response({'error': f'Failed to rename profile image.'}, status=500)

            relative_file_path = os.path.join(profile_dir_relative, new_filename).replace('\\', '/')
            user.profile_image = settings.MEDIA_URL + relative_file_path

        user.username = new_username

    user.first_name = new_first_name
    user.last_name = new_last_name
    user.save()

    return Response({'message': 'User updated successfully.'}, status=200)

def delete_user_datasets(user):
    """
    Deletes all datasets owned by a specific user, including their associated files.

    This function:
    - Retrieves all Dataset objects for the given user.
    - Deletes the dataset folders and their contents from the filesystem.
    - Removes the dataset entries from the database.

    Parameters
    ----------
    user : GeneralUser
        The user whose datasets should be deleted.

    Notes
    -----
    - Files are deleted using os.walk to ensure all nested directories are removed.
    - Errors during filesystem deletion are logged but do not stop dataset deletion.
    """
    
    user_datasets = Dataset.objects.filter(owner=user)

    for dataset in user_datasets:
        dataset_dir = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)
        if os.path.exists(dataset_dir):
            try:
                for root, dirs, files in os.walk(dataset_dir, topdown=False):
                    for file in files:
                        os.remove(os.path.join(root, file))
                    for dir in dirs:
                        os.rmdir(os.path.join(root, dir))
                os.rmdir(dataset_dir)
            except Exception as e:
                print(f"Error deleting dataset folder: {str(e)}")
        dataset.delete()

@api_view(['DELETE'])
def delete_user(request):
    """
    Deletes the authenticated user's account, profile image, and all associated datasets.

    This view:
    - Validates the user token.
    - Deletes the user's profile image from disk.
    - Deletes all datasets owned by the user, including their files.
    - Deletes the user account itself.

    Parameters
    ----------
    request : Request
        The HTTP DELETE request with authentication headers.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    try:
        profile_dir_relative = 'profileImages'
        profile_dir_absolute = os.path.join(settings.MEDIA_ROOT, profile_dir_relative)
        profile_images = [f for f in os.listdir(profile_dir_absolute) if f.startswith(user.username + ".")]
        for image_file in profile_images:
            image_path = os.path.join(profile_dir_absolute, image_file)
            if os.path.exists(image_path) and os.path.isfile(image_path):
                os.remove(image_path)

        delete_user_datasets(user)
        user.delete()

        return Response({'message': 'Account and all associated datasets deleted successfully.'}, status=200)

    except Exception as e:
        return Response({'error': f'Failed to delete user data: {str(e)}'}, status=500)

@api_view(['GET'])
def dist_user_data(request, username):
    """
    Returns public profile information for a user identified by username.

    This view is used to display limited user information (e.g., on dataset or profile pages),
    without requiring authentication.

    Parameters
    ----------
    request : Request
        The HTTP GET request.
    username : str
        The username of the user whose public data is being requested.
    """
    
    try:
        user = GeneralUser.objects.get(username=username)
    except GeneralUser.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    user_data = {
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'profile_image': user.profile_image
    }

    return Response(user_data, status=200)

@api_view(['POST'])
def search(request):
    """
    Searches datasets and users by a partial match on the provided text.

    This view:
    - Accepts a search term from the request body.
    - Performs a case-insensitive search on dataset titles and usernames.
    - Returns up to 3 matches for each category.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing a 'text' field.

    Returns
    -------
    Response
        JSON response with:
        - 'datasets': a list of matched dataset titles
        - 'users': a list of matched usernames
        If no text is provided, both lists are empty.
    """
    
    text = request.data.get('text', '').strip()
    if not text:
        return Response({'datasets': [], 'users': []})

    datasets = Dataset.objects.filter(title__icontains=text).order_by('title')[:3]
    users = GeneralUser.objects.filter(username__icontains=text).order_by('username')[:3]

    datasets_data = [{'title': d.title} for d in datasets]
    users_data = [{'username': u.username} for u in users]

    return Response({'datasets': datasets_data, 'users': users_data})
