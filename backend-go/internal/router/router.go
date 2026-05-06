package router

import (
	"log"
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/luvky/milog-backend/internal/config"
	"github.com/luvky/milog-backend/internal/handlers"
	internalMiddleware "github.com/luvky/milog-backend/internal/middleware"
	"github.com/luvky/milog-backend/internal/services"
)

func NewRouter(cfg *config.Config) *gin.Engine {
	r := gin.Default()

	// CORS middleware
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "https://mealnote-frontend.vercel.app", "https://www.milog.my.id", "https://milog.my.id", cfg.FrontendURL},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposeHeaders:    []string{"Content-Length", "Link"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Services
	geminiSvc := services.NewGeminiService(cfg)
	cldSvc := services.NewCloudinaryService(cfg)
	duitkuSvc := services.NewDuitkuService(cfg)
	emailSvc := services.NewEmailService(cfg)

	// Handlers
	authH := handlers.NewAuthHandler(cfg, cldSvc, emailSvc)
	foodH := handlers.NewFoodLogHandler(geminiSvc, cldSvc)
	gamifyH := handlers.NewGamificationHandler()
	paymentH := handlers.NewPaymentHandler(duitkuSvc)

	// Root & Health
	r.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"success": true, "message": "MiLog Go Backend API", "status": "online"})
	})

	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "message": "API is running"})
		})

		// Auth routes
		auth := api.Group("/auth")
		{
			auth.POST("/register", authH.Register)
			auth.POST("/login", authH.Login)
			auth.POST("/google", authH.GoogleLogin)
			auth.POST("/forgot-password", internalMiddleware.RateLimit(1.0/120.0, 1), authH.ForgotPassword)
			auth.POST("/verify-otp", authH.VerifyOTP)
			auth.POST("/resend-verification", authH.ResendVerificationOTP)
			auth.POST("/reset-password", authH.ResetPassword)
			
			protectedAuth := auth.Group("/")
			protectedAuth.Use(internalMiddleware.Auth(cfg))
			{
				protectedAuth.GET("/me", authH.GetMe)
				protectedAuth.PUT("/profile", authH.UpdateProfile)
				protectedAuth.POST("/avatar", authH.UploadAvatar)
			}
		}

		// Payment Callback (Unprotected)
		payments := api.Group("/payments")
		{
			payments.POST("/callback", paymentH.Callback)
		}

		// Protected Routes
		protected := api.Group("/")
		protected.Use(internalMiddleware.Auth(cfg))
		{
			// Food Logs
			foodLogs := protected.Group("/food-logs")
			{
				foodLogs.POST("", foodH.Create)
				foodLogs.GET("", foodH.List)
				foodLogs.GET("/today", foodH.TodaySummary)
				foodLogs.GET("/:id", foodH.Detail)
				foodLogs.DELETE("/:id", foodH.Delete)
				foodLogs.GET("/:id/insight", foodH.Insight)
			}

			// Insights (separate group to avoid /:id param conflict)
			insights := protected.Group("/insights")
			{
				insights.GET("/dashboard", foodH.DashboardInsight)
			}

			// Detection
			detect := protected.Group("/detect")
			{
				detect.POST("/analyze", foodH.Analyze)
				detect.POST("/reanalyze", foodH.Reanalyze)
			}

			// Gamification
			gamification := protected.Group("/gamification")
			{
				gamification.GET("/stats", gamifyH.GetStats)
				gamification.GET("/calendar", gamifyH.GetCalendar)
			}

			// Payment Create (Protected)
			apiPayments := protected.Group("/payments")
			{
				apiPayments.POST("/create", paymentH.CreateOrder)
			}
		}
	}

	log.Println("Router configured successfully using Gin")
	return r
}
