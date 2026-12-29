CREATE DATABASE Local_VPS;

USE Local_VPS;

DROP TABLE IF EXISTS dbo.video_processing;

CREATE TABLE dbo.video_processing (
	video_id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
	original_video_url VARCHAR(2048) NOT NULL,
	master_playlist_url VARCHAR(2048) NOT NULL,
	thumbnail_url VARCHAR(2048) NOT NULL,
	duration DECIMAL(10,2) NULL,
	resolution VARCHAR(10) NULL,
	processing_status VARCHAR(10) NOT NULL DEFAULT 'pending',
	error_messages VARCHAR(MAX) NULL,
	created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
	updated_at DATETIME2 NULL
)


SELECT * FROM dbo.video_processing;


INSERT INTO video_processing(original_video_url, master_playlist_url, thumbnail_url, duration, resolution, processing_status ) VALUES(
	'https://netflix-videos-870329291306-ap-south-1-an.s3.ap-south-1.amazonaws.com/processed/1797772492792-video2/master.m3u8',
	'https://netflix-videos-870329291306-ap-south-1-an.s3.ap-south-1.amazonaws.com/processed/1797772492792-video2/master.m3u8',
	'https://img.magnific.com/free-photo/closeup-scarlet-macaw-from-side-view-scarlet-macaw-closeup-head_488145-3540.jpg?semt=ais_hybrid&w=740&q=80',
	150,
	'1920x1280',
	'pending'
)