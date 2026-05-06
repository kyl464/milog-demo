package services

import (
	"context"
	"fmt"
	"io"
	"log"
	"strings"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
	"github.com/luvky/milog-backend/internal/config"
)

type CloudinaryService struct {
	cl *cloudinary.Cloudinary
}

func NewCloudinaryService(cfg *config.Config) *CloudinaryService {
	if cfg.CloudinaryName == "" || cfg.CloudinaryKey == "" || cfg.CloudinarySecret == "" {
		log.Println("Warning: Cloudinary credentials missing. Uploads will fail.")
		return &CloudinaryService{cl: nil}
	}

	cld, err := cloudinary.NewFromParams(cfg.CloudinaryName, cfg.CloudinaryKey, cfg.CloudinarySecret)
	if err != nil {
		log.Printf("Failed to initialize Cloudinary: %v", err)
		return &CloudinaryService{cl: nil}
	}

	cld.Config.URL.Secure = true

	log.Println("Cloudinary service initialized successfully")
	return &CloudinaryService{cl: cld}
}

func (s *CloudinaryService) UploadImage(ctx context.Context, file io.Reader, folder string) (string, error) {
	if s.cl == nil {
		return "", nil // Or return a mock URL for development
	}

	resp, err := s.cl.Upload.Upload(ctx, file, uploader.UploadParams{
		Folder: folder,
	})
	if err != nil {
		log.Printf("Cloudinary raw upload error: %+v", err)
		return "", err
	}

	if resp.Error.Message != "" {
		log.Printf("Cloudinary API error: %s", resp.Error.Message)
		return "", fmt.Errorf("cloudinary error: %s", resp.Error.Message)
	}

	log.Printf("Cloudinary response received: %+v", resp)
	
	finalUrl := resp.SecureURL
	if finalUrl == "" {
		finalUrl = resp.URL
	}

	log.Printf("Cloudinary upload processed URL: %s", finalUrl)
	return finalUrl, nil
}

func (s *CloudinaryService) DeleteImage(ctx context.Context, publicID string) error {
	if s.cl == nil || publicID == "" {
		return nil
	}

	resp, err := s.cl.Upload.Destroy(ctx, uploader.DestroyParams{
		PublicID: publicID,
	})
	if err != nil {
		log.Printf("Cloudinary delete error: %v", err)
		return err
	}

	log.Printf("Cloudinary asset deleted: %s, result: %s", publicID, resp.Result)
	return nil
}

func (s *CloudinaryService) ExtractPublicID(imageURL string) string {
	if imageURL == "" || !strings.Contains(imageURL, "cloudinary.com") {
		return ""
	}

	parts := strings.Split(imageURL, "/")
	uploadIdx := -1
	for i, p := range parts {
		if p == "upload" {
			uploadIdx = i
			break
		}
	}

	if uploadIdx == -1 || uploadIdx+1 >= len(parts) {
		return ""
	}

	startIdx := uploadIdx + 1
	// Skip version segment (v12345678)
	if len(parts[startIdx]) > 0 && parts[startIdx][0] == 'v' {
		isVersion := true
		for _, c := range parts[startIdx][1:] {
			if c < '0' || c > '9' {
				isVersion = false
				break
			}
		}
		if isVersion {
			startIdx++
		}
	}

	if startIdx >= len(parts) {
		return ""
	}

	// Rejoin the rest (handles folders like "avatars/xyz")
	publicIdWithExt := strings.Join(parts[startIdx:], "/")
	
	// Remove extension
	dotIdx := strings.LastIndex(publicIdWithExt, ".")
	if dotIdx != -1 {
		return publicIdWithExt[:dotIdx]
	}
	
	return publicIdWithExt
}
