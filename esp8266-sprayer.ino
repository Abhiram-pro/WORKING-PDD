
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

// WiFi Configuration
const char* STA_SSID = "YourWiFi";            // Replace with your Wi-Fi network SSID
const char* STA_PASSWORD = "YourPassword";    // Replace with your Wi-Fi password
const char* AP_SSID = "SmartSprayer_AP";      // Fallback Access Point name
const char* AP_PASSWORD = "sprayer123";       // Fallback Access Point password

// Pin Definitions
// Use GPIO numbers directly for compatibility with all ESP8266 boards
const int PUMP_PIN = 5;         // GPIO5 (D1 on NodeMCU) - Relay for pump motor
const int LED_PIN = 2;          // GPIO2 (D4 on NodeMCU) - Built-in LED for status

// Spray Configuration
const int BASE_SPRAY_DURATION = 2000;      // Base duration in milliseconds (2 seconds)
const int MAX_SPRAY_DURATION = 10000;      // Maximum spray duration (10 seconds)
const int MIN_SPRAY_DURATION = 1000;       // Minimum spray duration (1 second)

// Web Server
ESP8266WebServer server(80);

// Global Variables
unsigned long lastSprayTime = 0;
int sprayCount = 0;

void setup() {
  // Initialize Serial Monitor
  Serial.begin(115200);
  delay(100);
  Serial.println("\n\n=================================");
  Serial.println("Smart Sprayer ESP8266 Starting...");
  Serial.println("=================================\n");

  // Initialize Pins
  pinMode(PUMP_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(PUMP_PIN, LOW);   // Pump OFF initially
  digitalWrite(LED_PIN, HIGH);   // LED OFF initially (inverted logic)

  // Setup WiFi Access Point
  setupWiFi();

  // Setup Web Server Routes
  setupServer();

  // Start the server
  server.begin();
  Serial.println("\n✓ HTTP Server started");
  Serial.println("=================================");
  Serial.println("Ready to receive spray commands!");
  Serial.println("=================================\n");
}

void loop() {
  server.handleClient();
}

// ==================== WiFi Setup ====================
void setupWiFi() {
  Serial.println("Connecting to Wi-Fi network...");

  WiFi.mode(WIFI_STA);
  WiFi.begin(STA_SSID, STA_PASSWORD);

  const uint8_t maxAttempts = 20; // ~10 seconds
  uint8_t attempt = 0;
  while (WiFi.status() != WL_CONNECTED && attempt < maxAttempts) {
    delay(500);
    Serial.print(".");
    attempt++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("✓ Connected to Wi-Fi network");
    Serial.print("  SSID: ");
    Serial.println(STA_SSID);
    Serial.print("  IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.println();
    return;
  }

  Serial.println();
  Serial.println("⚠️  Failed to join Wi-Fi. Starting fallback Access Point...");

  WiFi.disconnect();
  delay(100);

  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASSWORD, 1, false, 4);
  delay(500);

  IPAddress IP = WiFi.softAPIP();
  Serial.print("✓ Access Point Created: ");
  Serial.println(AP_SSID);
  Serial.print("✓ Password: ");
  Serial.println(AP_PASSWORD);
  Serial.print("✓ IP Address: ");
  Serial.println(IP);
  Serial.println();
}

// ==================== Web Server Setup ====================
void setupServer() {
  // Root endpoint - Status page
  server.on("/", HTTP_GET, handleRoot);
  
  // Trigger endpoint - Spray command
  server.on("/trigger", HTTP_GET, handleTrigger);
  
  // Status endpoint - Get device status
  server.on("/status", HTTP_GET, handleStatus);
  
  // Health check endpoint
  server.on("/health", HTTP_GET, handleHealth);
  
  // Handle 404
  server.onNotFound(handleNotFound);
}

// ==================== Route Handlers ====================

// Root endpoint - Welcome page
void handleRoot() {
  String html = "<html><head><title>Smart Sprayer</title>";
  html += "<style>body{font-family:Arial;padding:20px;background:#f0f0f0;}";
  html += ".card{background:white;padding:20px;border-radius:10px;box-shadow:0 2px 5px rgba(0,0,0,0.1);margin:10px 0;}";
  html += "h1{color:#667eea;}button{background:#667eea;color:white;border:none;padding:10px 20px;border-radius:5px;cursor:pointer;}";
  html += "button:hover{background:#764ba2;}</style></head><body>";
  html += "<h1>🌱 Smart Sprayer Control</h1>";
  html += "<div class='card'><h2>Device Status</h2>";
  html += "<p><strong>Status:</strong> Online ✓</p>";
  html += "<p><strong>Total Sprays:</strong> " + String(sprayCount) + "</p>";
  html += "<p><strong>IP Address:</strong> " + WiFi.softAPIP().toString() + "</p>";
  html += "</div>";
  html += "<div class='card'><h2>Test Spray</h2>";
  html += "<button onclick=\"fetch('/trigger?spray=1').then(r=>r.text()).then(alert)\">Test Spray (2s)</button>";
  html += "</div></body></html>";
  
  server.send(200, "text/html", html);
  Serial.println("📄 Root page accessed");
}

// Trigger endpoint - Main spray control
void handleTrigger() {
  // Enable CORS for web app
  server.sendHeader("Access-Control-Allow-Origin", "*");
  
  if (server.hasArg("spray")) {
    String sprayValue = server.arg("spray");
    
    // Get optional parameters
    String diseaseLabel = server.hasArg("disease") ? server.arg("disease") : "Unknown";
    String confidence = server.hasArg("confidence") ? server.arg("confidence") : "0";
    int duration = server.hasArg("duration") ? server.arg("duration").toInt() : BASE_SPRAY_DURATION;
    
    // Validate and constrain duration
    if (duration < MIN_SPRAY_DURATION) duration = MIN_SPRAY_DURATION;
    if (duration > MAX_SPRAY_DURATION) duration = MAX_SPRAY_DURATION;
    
    if (sprayValue == "1") {
      // Execute spray
      executeSprayer(duration, diseaseLabel, confidence);
      
      String response = "Spray executed successfully!\n";
      response += "Disease: " + diseaseLabel + "\n";
      response += "Confidence: " + confidence + "%\n";
      response += "Duration: " + String(duration) + "ms";
      
      server.send(200, "text/plain", response);
    } else {
      server.send(400, "text/plain", "Invalid spray value. Use spray=1");
      Serial.println("❌ Invalid spray command received");
    }
  } else {
    server.send(400, "text/plain", "Missing 'spray' parameter");
    Serial.println("❌ Missing spray parameter");
  }
}

// Status endpoint
void handleStatus() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  
  String json = "{";
  json += "\"status\":\"online\",";
  json += "\"sprayCount\":" + String(sprayCount) + ",";
  json += "\"lastSpray\":" + String(lastSprayTime) + ",";
  json += "\"uptime\":" + String(millis()) + ",";
  json += "\"ip\":\"" + WiFi.softAPIP().toString() + "\"";
  json += "}";
  
  server.send(200, "application/json", json);
  Serial.println("📊 Status requested");
}

// Health check endpoint
void handleHealth() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "text/plain", "OK");
}

// 404 handler
void handleNotFound() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  String message = "404 - Not Found\n\n";
  message += "URI: " + server.uri() + "\n";
  message += "Method: " + String((server.method() == HTTP_GET) ? "GET" : "POST") + "\n";
  server.send(404, "text/plain", message);
  Serial.println("❌ 404 - Page not found: " + server.uri());
}

// ==================== Sprayer Control ====================

void executeSprayer(int duration, String disease, String confidence) {
  sprayCount++;
  lastSprayTime = millis();
  
  // Log spray details
  Serial.println("\n╔════════════════════════════════════════╗");
  Serial.println("║       SPRAY COMMAND RECEIVED          ║");
  Serial.println("╚════════════════════════════════════════╝");
  Serial.print("🦠 Disease Detected: ");
  Serial.println(disease);
  Serial.print("📊 Confidence: ");
  Serial.print(confidence);
  Serial.println("%");
  Serial.print("⏱️  Spray Duration: ");
  Serial.print(duration);
  Serial.println(" ms");
  Serial.print("🔢 Spray Count: ");
  Serial.println(sprayCount);
  Serial.println("────────────────────────────────────────");
  
  // Turn on status LED
  digitalWrite(LED_PIN, LOW);  // LED ON (inverted logic)
  
  // Activate pump
  Serial.println("💧 PUMP ACTIVATED - Spraying...");
  digitalWrite(PUMP_PIN, HIGH);
  
  // Spray for specified duration
  delay(duration);
  
  // Deactivate pump
  digitalWrite(PUMP_PIN, LOW);
  digitalWrite(LED_PIN, HIGH);  // LED OFF
  
  Serial.println("✓ PUMP DEACTIVATED - Spray complete");
  Serial.println("════════════════════════════════════════\n");
}

// ==================== Helper Functions ====================

// Calculate spray duration based on confidence percentage
int calculateSprayDuration(float confidencePercent) {
  // Higher confidence = longer spray duration
  // Formula: BASE_DURATION + (confidence/100 * additional_time)
  int additionalTime = (MAX_SPRAY_DURATION - BASE_SPRAY_DURATION) * (confidencePercent / 100.0);
  int totalDuration = BASE_SPRAY_DURATION + additionalTime;
  
  // Constrain to min/max values
  if (totalDuration < MIN_SPRAY_DURATION) totalDuration = MIN_SPRAY_DURATION;
  if (totalDuration > MAX_SPRAY_DURATION) totalDuration = MAX_SPRAY_DURATION;
  
  return totalDuration;
}
