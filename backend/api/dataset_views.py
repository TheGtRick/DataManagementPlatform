from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import *
from .views import get_user_from_token
from .serializers import DatasetSerializer
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.conf import settings
from urllib.parse import unquote
import os
import shutil
import zipfile
from io import BytesIO
from django.http import HttpResponse
from django.core.files.storage import default_storage

class DatasetList(APIView):
    """
    API view to retrieve a list of all datasets.

    Methods
    -------
    get(request):
        Returns a JSON response with all dataset entries.
    """
    
    def get(self, request):
        datasets = Dataset.objects.all()
        serializer = DatasetSerializer(datasets, many=True)
        return Response(serializer.data, status=200)

class ProfileDatasetList(APIView):
    """
    API view to retrieve datasets owned by the authenticated user.

    Methods
    -------
    get(request):
        Returns a list of datasets that belong to the user identified by the token.
    """
    
    def get(self, request):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)

        datasets = Dataset.objects.filter(owner=user)
        serializer = DatasetSerializer(datasets, many=True)
        return Response(serializer.data, status=200)

class DistUserDatasetList(APIView):
    """
    API view to retrieve datasets owned by a specific user, identified by their username.

    Methods
    -------
    get(request, username):
        Returns a list of datasets belonging to the specified user.
    """
    
    def get(self, request, username):
        try:
            user = GeneralUser.objects.get(username=username)
        except GeneralUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)

        datasets = Dataset.objects.filter(owner=user)
        serializer = DatasetSerializer(datasets, many=True)
        return Response(serializer.data, status=200)

class LikedDataset(APIView):
    """
    API view to retrieve datasets liked by the authenticated user.

    Methods
    -------
    get(request):
        Returns a list of datasets that the user has marked as liked.
    """
    
    def get(self, request):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)

        liked_datasets = LikesAndViewsDataset.objects.filter(user=user, liked=True)
        dataset_ids = [item.dataset.id for item in liked_datasets]
        datasets = Dataset.objects.filter(id__in=dataset_ids)
        serializer = DatasetSerializer(datasets, many=True)
        return Response(serializer.data, status=200)

class RecentlyViewedDataset(APIView):
    """
    API view to retrieve datasets recently viewed by the authenticated user.

    Methods
    -------
    get(request):
        Returns a list of datasets that the user has viewed, sorted by most recent.
    """
    
    def get(self, request):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)

        viewed_datasets = LikesAndViewsDataset.objects.filter(user=user, viewed=True).order_by('-timestamp')
        dataset_ids = [item.dataset.id for item in viewed_datasets]
        datasets = Dataset.objects.filter(id__in=dataset_ids)
        serializer = DatasetSerializer(datasets, many=True)
        return Response(serializer.data, status=200)

class UploadDatasetView(APIView):
    """
    API view to handle dataset uploads by authenticated users.

    Attributes
    ----------
    parser_classes : tuple
        Specifies the parsers used to handle multipart/form-data requests.
    ALL_ALLOWED_EXTENSIONS : list
        List of all supported file extensions grouped by type.

    Methods
    -------
    get_dataset_type(ext):
        Returns a string indicating the dataset type based on the file extension.
    is_valid_file_type(file):
        Validates whether the uploaded file has an allowed extension.
    post(request, *args, **kwargs):
        Handles file upload and dataset creation if the request is valid.
    """
    
    parser_classes = (MultiPartParser, FormParser)

    TABULAR_FILE_EXTENSIONS = ['csv', 'xlsx', 'json', 'tsv']
    AUDIO_FILE_EXTENSIONS = ['mp3', 'wav', 'aac', 'flac', 'ogg', 'wma', 'm4a']
    VIDEO_FILE_EXTENSIONS = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm']
    IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff', 'svg', 'webp']
    TEXT_FILE_EXTENSIONS = ['txt', 'md', 'rtf', 'log', 'xml', 'html', 'htm']

    ALL_ALLOWED_EXTENSIONS = (
        TABULAR_FILE_EXTENSIONS +
        AUDIO_FILE_EXTENSIONS +
        VIDEO_FILE_EXTENSIONS +
        IMAGE_FILE_EXTENSIONS +
        TEXT_FILE_EXTENSIONS
    )

    def get_dataset_type(self, ext):
        ext = ext.lower()
        if ext in self.TABULAR_FILE_EXTENSIONS:
            return 'Tabular'
        elif ext in self.AUDIO_FILE_EXTENSIONS:
            return 'Audio'
        elif ext in self.VIDEO_FILE_EXTENSIONS:
            return 'Video'
        elif ext in self.IMAGE_FILE_EXTENSIONS:
            return 'Image'
        elif ext in self.TEXT_FILE_EXTENSIONS:
            return 'Text'
        else:
            return 'Unknown'

    def is_valid_file_type(self, file):
        file_extension = file.name.split('.')[-1].lower()
        return file_extension in self.ALL_ALLOWED_EXTENSIONS

    def post(self, request, *args, **kwargs):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)

        title = request.data.get('title')
        if Dataset.objects.filter(title=title).exists():
            return Response({'error': 'Title already exists'}, status=400)
        description = request.data.get('description')
        tags_json = request.data.get('tags', '[]')  # tags comes as JSON string
        try:
            import json
            tags = json.loads(tags_json)
            if not isinstance(tags, list):
                raise ValueError()
        except Exception:
            return Response({'error': 'Tags must be a JSON array.'}, status=400)

        files = request.FILES.getlist('files') or []

        if not title or not description or not files:
            return Response({'error': 'Title, description, and at least one file are required.'}, status=400)

        # Validate file types
        for file in files:
            if not self.is_valid_file_type(file):
                return Response({'error': f'Invalid file type: {file.name}. Only valid file types are allowed!'}, status=400)

        # Calculate total size
        total_size = sum(file.size for file in files)
        total_size_mb = total_size / (1024 * 1024)

        # Determine dataset type
        first_file_ext = files[0].name.split('.')[-1].lower()
        dataset_type = self.get_dataset_type(first_file_ext)

        folder_name = title.replace(" ", "_")
        relative_folder_path = os.path.join('datasets', folder_name)
        absolute_folder_path = settings.DATASETS_ROOT / folder_name

        if not str(absolute_folder_path.resolve()).startswith(str(settings.DATASETS_ROOT.resolve())):
            return Response({'error': 'Invalid folder path.'}, status=400)

        os.makedirs(absolute_folder_path, exist_ok=True)

        file_count = 0

        for file in files:
            file_count += 1
            file_name = os.path.basename(file.name)
            relative_file_path = os.path.join('datasets', folder_name, file_name)
            saved_path = default_storage.save(relative_file_path, file)

        Dataset.objects.create(
            title=title,
            description=description,
            size=round(total_size_mb, 2),
            dataset_type=dataset_type,
            owner=user,
            files_count=file_count,
            folder_path=relative_folder_path,
            tags=tags 
        )

        return Response({'message': 'Dataset uploaded successfully!'}, status=200)

class DatasetDetailsView(APIView):
    """
    API view to retrieve detailed metadata and file URLs for a specific dataset.

    Methods
    -------
    get(request, title):
        Returns dataset metadata and associated file URLs.
        Tracks view count and user interactions.
        If the user is the owner, marks them as such.
    """
    
    def get(self, request, title):
        title = unquote(title)
        is_owner = False
        try:
            dataset = Dataset.objects.get(title=title)
        except Dataset.DoesNotExist:
            return Response({'error': 'Dataset not found'}, status=404)
        
        user = get_user_from_token(request)
        if user:
            if user.username == dataset.owner.username:
                is_owner = True
            interaction, created = LikesAndViewsDataset.objects.get_or_create(
                user=user,
                dataset=dataset,
                defaults={'viewed': True, 'timestamp': timezone.now()}
            )
            if created:
                dataset.views += 1
                dataset.save()
            else:
                interaction.viewed = True
                interaction.timestamp = timezone.now()
                interaction.save()
        dataset.views += 1
        dataset.save()

        folder_absolute_path = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)
        file_urls = []
        if os.path.exists(folder_absolute_path):
            for file_name in os.listdir(folder_absolute_path):
                file_relative_path = os.path.join(dataset.folder_path, file_name).replace('\\', '/')
                file_url = settings.MEDIA_URL + file_relative_path
                file_urls.append(file_url)

        serializer = DatasetSerializer(dataset)
        dataset_data = serializer.data
        dataset_data['files'] = file_urls
        dataset_data['is_owner'] = is_owner

        return Response({'message': 'All good! Take the files', 'dataset': dataset_data}, status=200)


class DownloadDatasetView(APIView):
    """
    API view to allow authenticated users to download a dataset as a ZIP archive.

    Methods
    -------
    get(request, title):
        Retrieves all files associated with a dataset, compresses them into a ZIP,
        and returns the archive as an HTTP response with download headers.
        Increments the download count for the dataset.
        Returns appropriate error messages for missing datasets or files,
        or if the user is not authenticated.
    """
    
    def get(self, request, title):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)
        try:
            dataset = Dataset.objects.get(title=title)
        except Dataset.DoesNotExist:
            return Response({'error': 'Dataset not found'}, status=404)

        folder_absolute_path = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)

        if not os.path.exists(folder_absolute_path):
            return Response({'error': 'Dataset files not found'}, status=404)

        zip_buffer = BytesIO()

        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
            for root, dirs, files in os.walk(folder_absolute_path):
                for file in files:
                    file_path = os.path.join(root, file)
                    arcname = os.path.relpath(file_path, start=folder_absolute_path)
                    zip_file.write(file_path, arcname)

        zip_buffer.seek(0)
        dataset.downloads += 1
        dataset.save()

        response = HttpResponse(zip_buffer, content_type='application/zip')
        response['Content-Disposition'] = f'attachment; filename="{dataset.title}.zip"'
        return response

@api_view(['POST'])
def toggle_like_dataset(request):
    """
    Toggle the like status of a dataset for the authenticated user.

    This view:
    - Requires the user to be authenticated via token.
    - Accepts a dataset title in the request body.
    - Likes the dataset if not already liked, or unlikes it if already liked.
    - Updates the like count accordingly.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing the dataset title.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized. Please log in to like.'}, status=401)

    title = request.data.get('title')
    if not title:
        return Response({'error': 'Dataset title is required.'}, status=400)

    try:
        dataset = Dataset.objects.get(title=title)
    except Dataset.DoesNotExist:
        return Response({'error': 'Dataset not found.'}, status=404)

    interaction, created = LikesAndViewsDataset.objects.get_or_create(
        user=user,
        dataset=dataset,
        defaults={'liked': True}
    )

    if not created:
        if interaction.liked:
            interaction.liked = False
            dataset.likes = max(dataset.likes - 1, 0)
        else:
            interaction.liked = True
            dataset.likes += 1
        interaction.save()
        dataset.save()
    else:
        dataset.likes += 1
        dataset.save()

    return Response(status=200)

@api_view(['PATCH'])
def update_dataset(request, title):
    """
    Update the metadata of an existing dataset owned by the authenticated user.

    This view allows a user to:
    - Change the dataset title, description, and tags.
    - Rename the corresponding folder if the title is updated.
    - Validate ownership and ensure the new title is unique.

    Parameters
    ----------
    request : Request
        The HTTP PATCH request containing optional updates for title, description, or tags.
    title : str
        The current title of the dataset to be updated.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    try:
        dataset = Dataset.objects.get(title=title, owner=user)
    except Dataset.DoesNotExist:
        return Response({'error': 'Dataset not found or you do not have permission.'}, status=404)

    new_title = request.data.get('title', dataset.title).strip()
    new_description = request.data.get('description', dataset.description).strip()
    new_tags = request.data.get('tags', dataset.tags)

    if new_title != dataset.title:
        if Dataset.objects.filter(title=new_title).exists():
            return Response({'error': 'Title already exists.'}, status=400)

        old_folder = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)
        new_folder_name = new_title.replace(" ", "_")
        new_folder = os.path.join(settings.MEDIA_ROOT, 'datasets', new_folder_name)

        try:
            if os.path.exists(old_folder):
                os.rename(old_folder, new_folder)
        except Exception as e:
            return Response({'error': f'Failed to rename folder: {str(e)}'}, status=500)

        dataset.title = new_title
        dataset.folder_path = os.path.relpath(new_folder, settings.MEDIA_ROOT)

    dataset.description = new_description
    dataset.tags = new_tags
    dataset.save()

    return Response({'message': 'Dataset updated successfully.'}, status=200)

class AddFilesToDatasetView(UploadDatasetView):
    """
    API view to add new files to an existing dataset owned by the authenticated user.

    Inherits from:
    -------------
    UploadDatasetView
        Reuses file validation and type detection methods.

    Methods
    -------
    post(request, title):
        Adds one or more new files to the specified dataset if the user is the owner.
        Files must match the dataset type and not already exist in the folder.
        Updates the dataset's size and file count upon success.
    """

    def post(self, request, title):
        user = get_user_from_token(request)
        if not user:
            return Response({'error': 'Unauthorized or invalid token.'}, status=401)

        try:
            dataset = Dataset.objects.get(title=title, owner=user)
        except Dataset.DoesNotExist:
            return Response({'error': 'Dataset not found or you do not have permission.'}, status=404)

        files = request.FILES.getlist('files') or []
        if not files:
            return Response({'error': 'No files provided.'}, status=400)

        folder_path = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)

        new_files_count = 0
        total_new_size = 0

        for file in files:
            if not self.is_valid_file_type(file):
                return Response({'error': f'Invalid file type: {file.name}.'}, status=400)

            ext = file.name.split('.')[-1].lower()
            file_type = self.get_dataset_type(ext)
            if file_type != dataset.dataset_type:
                return Response({'error': f'File "{file.name}" type does not match dataset type ({dataset.dataset_type}).'}, status=400)

            relative_save_path = os.path.join(dataset.folder_path, file.name)
            if default_storage.exists(relative_save_path):
                return Response({'error': f'File already exists: {file.name}'}, status=400)

            default_storage.save(relative_save_path, file)
            total_new_size += file.size
            new_files_count += 1

        dataset.size += total_new_size / (1024 * 1024)
        dataset.files_count += new_files_count
        dataset.save()

        return Response({'message': f'{new_files_count} files added successfully.'}, status=200)

@api_view(['POST'])
def delete_files(request, title):
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    try:
        dataset = Dataset.objects.get(title=title, owner=user)
    except Dataset.DoesNotExist:
        return Response({'error': 'Dataset not found or you do not have permission.'}, status=404)

    files_to_delete = request.data.get('files', [])
    if not files_to_delete or not isinstance(files_to_delete, list):
        return Response({'error': 'Provide a list of files to delete.'}, status=400)

    total_deleted_size = 0
    deleted_files_count = 0

    for filename in files_to_delete:
        relative_path = os.path.join(dataset.folder_path, filename)
        absolute_path = os.path.join(settings.MEDIA_ROOT, relative_path)

        if os.path.exists(absolute_path) and os.path.isfile(absolute_path):
            try:
                file_size = os.path.getsize(absolute_path)
                os.remove(absolute_path)
                total_deleted_size += file_size
                deleted_files_count += 1
            except Exception as e:
                return Response({'error': f'Failed to delete file {filename}: {str(e)}'}, status=500)
        else:
            return Response({'error': f'File not found: {filename}'}, status=404)

    dataset.size -= total_deleted_size / (1024 * 1024)
    dataset.files_count = max(dataset.files_count - deleted_files_count, 0)
    dataset.save()

    return Response({'message': f'{deleted_files_count} files deleted successfully.'}, status=200)

@api_view(['DELETE'])
def delete_dataset(request, title):
    """
    Delete specific files from a dataset owned by the authenticated user.

    This view:
    - Verifies ownership of the dataset.
    - Accepts a list of filenames in the request body.
    - Deletes the specified files from storage if they exist.
    - Updates the dataset's file count and total size accordingly.

    Parameters
    ----------
    request : Request
        The HTTP POST request containing the list of files to delete.
    title : str
        The title of the dataset from which files are to be deleted.
    """
    
    user = get_user_from_token(request)
    if not user:
        return Response({'error': 'Unauthorized or invalid token.'}, status=401)

    try:
        dataset = Dataset.objects.get(title=title, owner=user)
    except Dataset.DoesNotExist:
        return Response({'error': 'Dataset not found or you do not have permission.'}, status=404)

    folder_path = os.path.join(settings.MEDIA_ROOT, dataset.folder_path)

    if os.path.isdir(folder_path):
        try:
            shutil.rmtree(folder_path)
        except Exception as e:
            return Response({'error': f'Failed to delete Dataset: {str(e)}'}, status=500)

    dataset.delete()
    return Response({'message': 'Dataset and its files deleted successfully.'}, status=200)
