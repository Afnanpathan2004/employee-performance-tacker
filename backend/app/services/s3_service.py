"""
S3/MinIO service for file storage operations.
"""
import boto3
from botocore.exceptions import ClientError
from typing import Optional
import structlog

from app.core.config import settings

logger = structlog.get_logger()


class S3Service:
    """Service for S3/MinIO file operations."""
    
    def __init__(self):
        self.client = boto3.client(
            's3',
            endpoint_url=settings.s3_endpoint,
            aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key,
            region_name=settings.s3_region
        )
        self.bucket_name = settings.s3_bucket_name
        
        # Ensure bucket exists
        self._ensure_bucket_exists()
    
    def _ensure_bucket_exists(self):
        """Create bucket if it doesn't exist."""
        try:
            self.client.head_bucket(Bucket=self.bucket_name)
        except ClientError as e:
            error_code = e.response['Error']['Code']
            if error_code == '404':
                try:
                    self.client.create_bucket(Bucket=self.bucket_name)
                    logger.info("Created S3 bucket", bucket=self.bucket_name)
                except ClientError as create_error:
                    logger.error("Failed to create S3 bucket", error=str(create_error))
            else:
                logger.error("S3 bucket check failed", error=str(e))
    
    async def upload_file(self, content: bytes, key: str, content_type: str) -> str:
        """
        Upload file content to S3/MinIO.
        
        Args:
            content: File content as bytes
            key: S3 object key (path)
            content_type: MIME content type
            
        Returns:
            S3 path URL
        """
        try:
            self.client.put_object(
                Bucket=self.bucket_name,
                Key=key,
                Body=content,
                ContentType=content_type,
                ServerSideEncryption='AES256'  # Enable encryption at rest
            )
            
            s3_path = f"s3://{self.bucket_name}/{key}"
            logger.info("File uploaded to S3", key=key, size=len(content))
            return s3_path
            
        except ClientError as e:
            logger.error("S3 upload failed", key=key, error=str(e))
            raise Exception(f"Failed to upload file to storage: {str(e)}")
    
    async def download_file(self, key: str) -> bytes:
        """
        Download file content from S3/MinIO.
        
        Args:
            key: S3 object key (path)
            
        Returns:
            File content as bytes
        """
        try:
            response = self.client.get_object(Bucket=self.bucket_name, Key=key)
            content = response['Body'].read()
            logger.info("File downloaded from S3", key=key, size=len(content))
            return content
            
        except ClientError as e:
            logger.error("S3 download failed", key=key, error=str(e))
            raise Exception(f"Failed to download file from storage: {str(e)}")
    
    async def generate_presigned_url(self, key: str, expiration: int = 3600) -> str:
        """
        Generate presigned URL for file download.
        
        Args:
            key: S3 object key (path)
            expiration: URL expiration time in seconds
            
        Returns:
            Presigned URL
        """
        try:
            url = self.client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket_name, 'Key': key},
                ExpiresIn=expiration
            )
            logger.info("Generated presigned URL", key=key, expiration=expiration)
            return url
            
        except ClientError as e:
            logger.error("Failed to generate presigned URL", key=key, error=str(e))
            raise Exception(f"Failed to generate download URL: {str(e)}")
    
    async def delete_file(self, key: str) -> bool:
        """
        Delete file from S3/MinIO.
        
        Args:
            key: S3 object key (path)
            
        Returns:
            True if successful
        """
        try:
            self.client.delete_object(Bucket=self.bucket_name, Key=key)
            logger.info("File deleted from S3", key=key)
            return True
            
        except ClientError as e:
            logger.error("S3 delete failed", key=key, error=str(e))
            return False
