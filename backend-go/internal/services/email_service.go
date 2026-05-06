package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"

	"github.com/luvky/milog-backend/internal/config"
)

type EmailService struct {
	cfg *config.Config
}

func NewEmailService(cfg *config.Config) *EmailService {
	return &EmailService{cfg: cfg}
}

type resendRequest struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	Subject string   `json:"subject"`
	Html    string   `json:"html"`
}

func (s *EmailService) SendOTP(to, code string) error {
	if s.cfg.ResendAPIKey == "" {
		return fmt.Errorf("RESEND_API_KEY not configured")
	}

	htmlBody := fmt.Sprintf(`
		<!DOCTYPE html>
		<html>
		<head>
			<meta charset="utf-8">
			<meta name="viewport" content="width=device-width, initial-scale=1.0">
			<title>MiLog Password Reset</title>
		</head>
		<body style="margin: 0; padding: 0; background-color: #121212; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #ffffff;">
			<table border="0" cellpadding="0" cellspacing="0" width="100%%" style="background-color: #121212;">
				<tr>
					<td align="center" style="padding: 40px 0;">
						<table border="0" cellpadding="0" cellspacing="0" width="400" style="background-color: #1e1e1e; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid #333;">
							<!-- Header -->
							<tr>
								<td align="center" style="padding: 40px 40px 20px 40px;">
									<h1 style="margin: 0; color: #ffafd7; font-size: 28px; font-weight: 700; letter-spacing: -1px;">MiLog</h1>
									<p style="margin: 10px 0 0 0; color: #b0b0b0; font-size: 14px;">Password Reset Verification</p>
								</td>
							</tr>
							
							<!-- Content -->
							<tr>
								<td style="padding: 20px 40px 30px 40px;">
									<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #e0e0e0;">
										Hello,<br><br>
										We received a request to reset your password. Use the verification code below to proceed:
									</p>
									
									<!-- OTP Box -->
									<div style="background: #2d2d2d; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0; border: 1px solid #444;">
										<span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #ffffff; font-family: monospace;">%s</span>
									</div>
									
									<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #999; text-align: center;">
										This code will expire in <strong>10 minutes</strong>.<br>
										If you didn't request this, you can safely ignore this email.
									</p>
								</td>
							</tr>
							
							<!-- Footer -->
							<tr>
								<td align="center" style="padding: 30px 40px; background-color: #1a1a1a; border-top: 1px solid #333;">
									<p style="margin: 0; font-size: 12px; color: #666;">
										&copy; 2026 MiLog &bull; Advanced AI Nutrition Tracking
									</p>
								</td>
							</tr>
						</table>
					</td>
				</tr>
			</table>
		</body>
		</html>
	`, code)

	reqBody := resendRequest{
		From:    fmt.Sprintf("MiLog <%s>", s.cfg.SMTPFrom),
		To:      []string{to},
		Subject: "MiLog - Your Password Reset Code",
		Html:    htmlBody,
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return fmt.Errorf("failed to marshal request: %w", err)
	}

	req, err := http.NewRequest("POST", "https://api.resend.com/emails", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.cfg.ResendAPIKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send request to Resend: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("Resend API returned HTTP %d: %s", resp.StatusCode, string(body))
	}

	return nil
}

func (s *EmailService) SendVerificationOTP(to, code string) error {
	if s.cfg.ResendAPIKey == "" {
		return fmt.Errorf("RESEND_API_KEY not configured")
	}

	htmlBody := fmt.Sprintf(`
		<!DOCTYPE html>
		<html>
		<head>
			<meta charset="utf-8">
			<meta name="viewport" content="width=device-width, initial-scale=1.0">
			<title>MiLog Email Verification</title>
		</head>
		<body style="margin: 0; padding: 0; background-color: #121212; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #ffffff;">
			<table border="0" cellpadding="0" cellspacing="0" width="100%%" style="background-color: #121212;">
				<tr>
					<td align="center" style="padding: 40px 0;">
						<table border="0" cellpadding="0" cellspacing="0" width="400" style="background-color: #1e1e1e; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid #333;">
							<!-- Header -->
							<tr>
								<td align="center" style="padding: 40px 40px 20px 40px;">
									<h1 style="margin: 0; color: #ffafd7; font-size: 28px; font-weight: 700; letter-spacing: -1px;">MiLog</h1>
									<p style="margin: 10px 0 0 0; color: #b0b0b0; font-size: 14px;">Verify Your Email Address</p>
								</td>
							</tr>
							
							<!-- Content -->
							<tr>
								<td style="padding: 20px 40px 30px 40px;">
									<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #e0e0e0;">
										Welcome to MiLog!<br><br>
										Please use the verification code below to confirm your email address and activate your account:
									</p>
									
									<!-- OTP Box -->
									<div style="background: #2d2d2d; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0; border: 1px solid #444;">
										<span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #ffffff; font-family: monospace;">%s</span>
									</div>
									
									<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #999; text-align: center;">
										This code will expire in <strong>10 minutes</strong>.<br>
										If you didn't create a MiLog account, you can safely ignore this email.
									</p>
								</td>
							</tr>
							
							<!-- Footer -->
							<tr>
								<td align="center" style="padding: 30px 40px; background-color: #1a1a1a; border-top: 1px solid #333;">
									<p style="margin: 0; font-size: 12px; color: #666;">
										&copy; 2026 MiLog &bull; Advanced AI Nutrition Tracking
									</p>
								</td>
							</tr>
						</table>
					</td>
				</tr>
			</table>
		</body>
		</html>
	`, code)

	reqBody := resendRequest{
		From:    fmt.Sprintf("MiLog <%s>", s.cfg.SMTPFrom),
		To:      []string{to},
		Subject: "MiLog - Verify Your Email Address",
		Html:    htmlBody,
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return fmt.Errorf("failed to marshal request: %w", err)
	}

	req, err := http.NewRequest("POST", "https://api.resend.com/emails", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+s.cfg.ResendAPIKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send request to Resend: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("Resend API returned HTTP %d: %s", resp.StatusCode, string(body))
	}

	return nil
}
