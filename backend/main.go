package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/mojocn/base64Captcha"
	"golang.org/x/crypto/bcrypt"
)

var dbConn *pgx.Conn
var jwtKey = []byte("super_secret_key_2026") // In production, load this from ENV
var store = base64Captcha.DefaultMemStore

// Models
type Article struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Excerpt   string    `json:"excerpt"`
	Author    string    `json:"author"`
	Category  string    `json:"category"`
	MediaURL  string    `json:"media_url,omitempty"`
	ImageURL  string    `json:"image_url,omitempty"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type User struct {
	ID           string `json:"id"`
	Email        string `json:"email"`
	Password     string `json:"password,omitempty"`
	Role         string `json:"role"`
	CaptchaID    string `json:"captcha_id,omitempty"`
	CaptchaValue string `json:"captcha_value,omitempty"`
}

type Staff struct {
	ID         string    `json:"id"`
	Name       string    `json:"name"`
	Position   string    `json:"position"`
	Department string    `json:"department"`
	Bio        string    `json:"bio,omitempty"`
	ImageURL   string    `json:"image_url,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}

type Competition struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Deadline    time.Time `json:"deadline"`
	CreatedAt   time.Time `json:"created_at"`
}

type Submission struct {
	ID             string    `json:"id"`
	CompetitionID  int       `json:"competition_id"`
	StudentEmail   string    `json:"student_email"`
	LiteratureType string    `json:"literature_type"`
	Content        string    `json:"content"`
	MediaURL       string    `json:"media_url"`
	AdminReview    string    `json:"admin_review"`
	Prize          string    `json:"prize"`
	Status         string    `json:"status"`
	CreatedAt      time.Time `json:"created_at"`
}

type Claims struct {
	Email string `json:"email"`
	Role  string `json:"role"`
	jwt.RegisteredClaims
}

func connectDB() {
	connString := "postgres://emagazine:emagazine@localhost:15432/emagazine_db"
	var err error

	for i := 0; i < 5; i++ {
		dbConn, err = pgx.Connect(context.Background(), connString)
		if err == nil {
			fmt.Println("Successfully connected to the database!")
			return
		}
		time.Sleep(2 * time.Second)
	}
	log.Fatal("Could not connect to database after retries: ", err)
}

func registerHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var user User
	err := json.NewDecoder(r.Body).Decode(&user)
	if err != nil || user.Email == "" || user.Password == "" {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if user.CaptchaID == "" || user.CaptchaValue == "" || !store.Verify(user.CaptchaID, user.CaptchaValue, true) {
		http.Error(w, "Invalid CAPTCHA", http.StatusBadRequest)
		return
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
	if err != nil {
		http.Error(w, "Error hashing password", http.StatusInternalServerError)
		return
	}

	// Default role is student.
	_, err = dbConn.Exec(context.Background(), "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'student')", user.Email, string(hashedPassword))
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			http.Error(w, "Email already exists", http.StatusConflict)
		} else {
			http.Error(w, "Database error", http.StatusInternalServerError)
		}
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"message": "User registered successfully"})
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var reqUser User
	err := json.NewDecoder(r.Body).Decode(&reqUser)
	if err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if reqUser.CaptchaID == "" || reqUser.CaptchaValue == "" || !store.Verify(reqUser.CaptchaID, reqUser.CaptchaValue, true) {
		http.Error(w, "Invalid CAPTCHA", http.StatusBadRequest)
		return
	}

	var dbPasswordHash string
	var dbRole string
	err = dbConn.QueryRow(context.Background(), "SELECT password_hash, role FROM users WHERE email=$1", reqUser.Email).Scan(&dbPasswordHash, &dbRole)
	if err != nil {
		http.Error(w, "Invalid email or password", http.StatusUnauthorized)
		return
	}

	err = bcrypt.CompareHashAndPassword([]byte(dbPasswordHash), []byte(reqUser.Password))
	if err != nil {
		http.Error(w, "Invalid email or password", http.StatusUnauthorized)
		return
	}

	expirationTime := time.Now().Add(24 * time.Hour)
	claims := &Claims{
		Email: reqUser.Email,
		Role:  dbRole,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString(jwtKey)
	if err != nil {
		http.Error(w, "Error generating token", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"token": tokenString,
		"email": reqUser.Email,
		"role":  dbRole,
	})
}

// Global CORS Middleware
func corsMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	}
}

// Base auth checking logic
func checkAuth(r *http.Request, requiredRole string) (*Claims, error) {
	authHeader := r.Header.Get("Authorization")
	if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
		return nil, fmt.Errorf("missing or invalid token")
	}

	tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenStr, claims, func(token *jwt.Token) (interface{}, error) {
		return jwtKey, nil
	})

	if err != nil || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	if requiredRole != "" && claims.Role != requiredRole {
		return nil, fmt.Errorf("forbidden")
	}

	return claims, nil
}

// Role Middlewares
func adminAuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return corsMiddleware(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "OPTIONS" {
			_, err := checkAuth(r, "admin")
			if err != nil {
				http.Error(w, err.Error(), http.StatusUnauthorized)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func staffAuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return corsMiddleware(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "OPTIONS" {
			_, err := checkAuth(r, "staff")
			if err != nil {
				http.Error(w, err.Error(), http.StatusUnauthorized)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func anyAuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return corsMiddleware(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "OPTIONS" {
			claims, err := checkAuth(r, "")
			if err != nil {
				http.Error(w, err.Error(), http.StatusUnauthorized)
				return
			}
			ctx := context.WithValue(r.Context(), "claims", claims)
			r = r.WithContext(ctx)
		}
		next.ServeHTTP(w, r)
	})
}

// ===================== ARTICLES =====================
func getArticlesHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	rows, err := dbConn.Query(context.Background(), "SELECT id, title, excerpt, author, category, media_url, image_url, status, created_at FROM articles WHERE status='published' ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var articles []Article
	for rows.Next() {
		var a Article
		if err := rows.Scan(&a.ID, &a.Title, &a.Excerpt, &a.Author, &a.Category, &a.MediaURL, &a.ImageURL, &a.Status, &a.CreatedAt); err == nil {
			articles = append(articles, a)
		}
	}
	if articles == nil {
		articles = []Article{}
	}
	json.NewEncoder(w).Encode(articles)
}

func getArticleHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	id := r.PathValue("id")
	var a Article
	err := dbConn.QueryRow(context.Background(), "SELECT id, title, excerpt, author, category, media_url, image_url, status, created_at FROM articles WHERE id=$1", id).
		Scan(&a.ID, &a.Title, &a.Excerpt, &a.Author, &a.Category, &a.MediaURL, &a.ImageURL, &a.Status, &a.CreatedAt)
	if err != nil {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(a)
}

func createArticleHandler(w http.ResponseWriter, r *http.Request) {
	var a Article
	if err := json.NewDecoder(r.Body).Decode(&a); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	if a.Status == "" {
		a.Status = "under_review"
	}
	err := dbConn.QueryRow(context.Background(),
		"INSERT INTO articles (title, excerpt, author, category, media_url, image_url, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, created_at",
		a.Title, a.Excerpt, a.Author, a.Category, a.MediaURL, a.ImageURL, a.Status).Scan(&a.ID, &a.CreatedAt)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(a)
}

func updateArticleHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var a Article
	if err := json.NewDecoder(r.Body).Decode(&a); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	res, err := dbConn.Exec(context.Background(),
		"UPDATE articles SET title=$1, excerpt=$2, author=$3, category=$4, media_url=$5, image_url=$6, status=$7 WHERE id=$8",
		a.Title, a.Excerpt, a.Author, a.Category, a.MediaURL, a.ImageURL, a.Status, id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	a.ID = id
	json.NewEncoder(w).Encode(a)
}

func deleteArticleHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	res, err := dbConn.Exec(context.Background(), "DELETE FROM articles WHERE id=$1", id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func getAllArticlesHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	rows, err := dbConn.Query(context.Background(), "SELECT id, title, excerpt, author, category, media_url, image_url, status, created_at FROM articles ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var articles []Article
	for rows.Next() {
		var a Article
		if err := rows.Scan(&a.ID, &a.Title, &a.Excerpt, &a.Author, &a.Category, &a.MediaURL, &a.ImageURL, &a.Status, &a.CreatedAt); err == nil {
			articles = append(articles, a)
		}
	}
	if articles == nil {
		articles = []Article{}
	}
	json.NewEncoder(w).Encode(articles)
}

func updateArticleStatusHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var data struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&data); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	res, err := dbConn.Exec(context.Background(), "UPDATE articles SET status=$1 WHERE id=$2", data.Status, id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"message": "Status updated successfully"})
}

// ===================== STAFF =====================
func getStaffHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	rows, err := dbConn.Query(context.Background(), "SELECT id, name, position, department, bio, image_url, created_at FROM staff ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var staff []Staff
	for rows.Next() {
		var s Staff
		if err := rows.Scan(&s.ID, &s.Name, &s.Position, &s.Department, &s.Bio, &s.ImageURL, &s.CreatedAt); err == nil {
			staff = append(staff, s)
		}
	}
	if staff == nil {
		staff = []Staff{}
	}
	json.NewEncoder(w).Encode(staff)
}

func getSingleStaffHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	id := r.PathValue("id")
	var s Staff
	err := dbConn.QueryRow(context.Background(), "SELECT id, name, position, department, bio, image_url, created_at FROM staff WHERE id=$1", id).
		Scan(&s.ID, &s.Name, &s.Position, &s.Department, &s.Bio, &s.ImageURL, &s.CreatedAt)
	if err != nil {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(s)
}

func createStaffHandler(w http.ResponseWriter, r *http.Request) {
	var s Staff
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	err := dbConn.QueryRow(context.Background(),
		"INSERT INTO staff (name, position, department, bio, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at",
		s.Name, s.Position, s.Department, s.Bio, s.ImageURL).Scan(&s.ID, &s.CreatedAt)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(s)
}

func updateStaffHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var s Staff
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	res, err := dbConn.Exec(context.Background(),
		"UPDATE staff SET name=$1, position=$2, department=$3, bio=$4, image_url=$5 WHERE id=$6",
		s.Name, s.Position, s.Department, s.Bio, s.ImageURL, id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	s.ID = id
	json.NewEncoder(w).Encode(s)
}

func deleteStaffHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	res, err := dbConn.Exec(context.Background(), "DELETE FROM staff WHERE id=$1", id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// ===================== COMPETITIONS =====================
func getCompetitionsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	rows, err := dbConn.Query(context.Background(), "SELECT id, title, description, deadline, created_at FROM competitions ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var comps []Competition
	for rows.Next() {
		var c Competition
		if err := rows.Scan(&c.ID, &c.Title, &c.Description, &c.Deadline, &c.CreatedAt); err == nil {
			comps = append(comps, c)
		}
	}
	if comps == nil {
		comps = []Competition{}
	}
	json.NewEncoder(w).Encode(comps)
}

func createCompetitionHandler(w http.ResponseWriter, r *http.Request) {
	var c Competition
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	err := dbConn.QueryRow(context.Background(),
		"INSERT INTO competitions (title, description, deadline) VALUES ($1, $2, $3) RETURNING id, created_at",
		c.Title, c.Description, c.Deadline).Scan(&c.ID, &c.CreatedAt)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(c)
}

// ===================== SUBMISSIONS =====================
func getSubmissionsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	rows, err := dbConn.Query(context.Background(), "SELECT id, competition_id, student_email, literature_type, content, media_url, admin_review, prize, status, created_at FROM submissions ORDER BY created_at DESC")
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var subs []Submission
	for rows.Next() {
		var s Submission
		if err := rows.Scan(&s.ID, &s.CompetitionID, &s.StudentEmail, &s.LiteratureType, &s.Content, &s.MediaURL, &s.AdminReview, &s.Prize, &s.Status, &s.CreatedAt); err == nil {
			subs = append(subs, s)
		}
	}
	if subs == nil {
		subs = []Submission{}
	}
	json.NewEncoder(w).Encode(subs)
}

func createSubmissionHandler(w http.ResponseWriter, r *http.Request) {
	claims, ok := r.Context().Value("claims").(*Claims)
	if !ok || claims == nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var s Submission
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	
	s.StudentEmail = claims.Email
	s.Status = "pending"

	err := dbConn.QueryRow(context.Background(),
		"INSERT INTO submissions (competition_id, student_email, literature_type, content, media_url, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, created_at",
		s.CompetitionID, s.StudentEmail, s.LiteratureType, s.Content, s.MediaURL, s.Status).Scan(&s.ID, &s.CreatedAt)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(s)
}

func reviewSubmissionHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var s struct {
		AdminReview string `json:"admin_review"`
	}
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	res, err := dbConn.Exec(context.Background(),
		"UPDATE submissions SET admin_review=$1, status='reviewed' WHERE id=$2",
		s.AdminReview, id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"message": "Reviewed successfully"})
}

func prizeSubmissionHandler(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var s struct {
		Prize string `json:"prize"`
	}
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}
	res, err := dbConn.Exec(context.Background(),
		"UPDATE submissions SET prize=$1, status='won' WHERE id=$2",
		s.Prize, id)
	if err != nil || res.RowsAffected() == 0 {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"message": "Prize announced successfully"})
}

func generateCaptchaHandler(w http.ResponseWriter, r *http.Request) {
	driver := base64Captcha.NewDriverDigit(80, 240, 5, 0.7, 80)
	captcha := base64Captcha.NewCaptcha(driver, store)
	id, b64s, _, err := captcha.Generate()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"captcha_id": id, "image": b64s})
}

func main() {
	connectDB()
	defer dbConn.Close(context.Background())

	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/captcha", corsMiddleware(generateCaptchaHandler))
	mux.HandleFunc("POST /api/register", corsMiddleware(registerHandler))
	mux.HandleFunc("POST /api/login", corsMiddleware(loginHandler))
	
	// Articles
	mux.HandleFunc("GET /api/articles", corsMiddleware(getArticlesHandler))
	mux.HandleFunc("GET /api/articles/{id}", corsMiddleware(getArticleHandler))
	mux.HandleFunc("POST /api/articles", anyAuthMiddleware(createArticleHandler))
	mux.HandleFunc("PUT /api/articles/{id}", adminAuthMiddleware(updateArticleHandler))
	mux.HandleFunc("DELETE /api/articles/{id}", adminAuthMiddleware(deleteArticleHandler))
	
	mux.HandleFunc("GET /api/admin/articles", anyAuthMiddleware(getAllArticlesHandler))
	mux.HandleFunc("PUT /api/articles/{id}/status", anyAuthMiddleware(updateArticleStatusHandler))

	// Staff Profiles
	mux.HandleFunc("GET /api/staff", corsMiddleware(getStaffHandler))
	mux.HandleFunc("GET /api/staff/{id}", corsMiddleware(getSingleStaffHandler))
	mux.HandleFunc("POST /api/staff", adminAuthMiddleware(createStaffHandler))
	mux.HandleFunc("PUT /api/staff/{id}", adminAuthMiddleware(updateStaffHandler))
	mux.HandleFunc("DELETE /api/staff/{id}", adminAuthMiddleware(deleteStaffHandler))

	// Competitions
	mux.HandleFunc("GET /api/competitions", corsMiddleware(getCompetitionsHandler))
	mux.HandleFunc("POST /api/competitions", adminAuthMiddleware(createCompetitionHandler))

	// Submissions
	mux.HandleFunc("GET /api/submissions", corsMiddleware(getSubmissionsHandler))
	mux.HandleFunc("POST /api/submissions", anyAuthMiddleware(createSubmissionHandler))
	mux.HandleFunc("PUT /api/submissions/{id}/review", adminAuthMiddleware(reviewSubmissionHandler))
	mux.HandleFunc("PUT /api/submissions/{id}/prize", staffAuthMiddleware(prizeSubmissionHandler))

	fmt.Println("Backend Server running on http://localhost:8080")
	err := http.ListenAndServe(":8080", mux)
	if err != nil {
		fmt.Println("Server failed to start:", err)
	}
}
