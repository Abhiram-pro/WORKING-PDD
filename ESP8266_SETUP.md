# 🔧 ESP8266 Smart Sprayer Setup Guide

## Hardware Requirements

### Components Needed:
1. **ESP8266 Board** (NodeMCU or Wemos D1 Mini)
2. **5V Relay Module** (for pump control)
3. **Water Pump** (5V or 12V DC)
4. **Power Supply** (appropriate for your pump)
5. **Jumper Wires**
6. **Breadboard** (optional)

## Wiring Diagram

```
ESP8266 (NodeMCU)          Relay Module          Pump Motor
─────────────────          ────────────          ──────────
D1 (GPIO5) ────────────→ IN (Signal)
GND ───────────────────→ GND
5V/VIN ────────────────→ VCC
                          COM ──────────────→ Pump (+)
                          NO (Normally Open)
                          
Power Supply
────────────
(+) ───────────────────→ Relay COM
(-) ───────────────────→ Pump (-)
```

### Pin Connections:
- **D1 (GPIO5)** → Relay Signal Pin (IN)
- **GND** → Relay GND
- **5V/VIN** → Relay VCC
- **D4 (GPIO2)** → Built-in LED (status indicator)

## Software Setup

### 1. Install Arduino IDE
Download from: https://www.arduino.cc/en/software

### 2. Install ESP8266 Board Support
1. Open Arduino IDE
2. Go to **File → Preferences**
3. Add this URL to "Additional Board Manager URLs":
   ```
   http://arduino.esp8266.com/stable/package_esp8266com_index.json
   ```
4. Go to **Tools → Board → Boards Manager**
5. Search for "esp8266"
6. Install "ESP8266 by ESP8266 Community"

### 3. Install Required Libraries
Go to **Sketch → Include Library → Manage Libraries**

Install:
- ✅ ESP8266WiFi (included with board package)
- ✅ ESP8266WebServer (included with board package)

### 4. Upload the Code
1. Open `esp8266-sprayer.ino` in Arduino IDE
2. Select your board:
   - **Tools → Board → ESP8266 Boards → NodeMCU 1.0 (ESP-12E Module)**
   - Or **Wemos D1 Mini** if using that board
3. Select the correct **Port** (Tools → Port)
4. Click **Upload** button (→)

### 5. Monitor Serial Output
1. Open **Tools → Serial Monitor**
2. Set baud rate to **115200**
3. You should see:
   ```
   =================================
   Smart Sprayer ESP8266 Starting...
   =================================
   
   ✓ Access Point Created: SmartSprayer_AP
   ✓ Password: sprayer123
   ✓ IP Address: 192.168.4.1
   ✓ HTTP Server started
   =================================
   Ready to receive spray commands!
   =================================
   ```

## Configuration

### WiFi Settings (in the code):
```cpp
const char* ssid = "SmartSprayer_AP";      // Change if needed
const char* password = "sprayer123";        // Change if needed
```

### Spray Duration Settings:
```cpp
const int BASE_SPRAY_DURATION = 2000;      // Base: 2 seconds
const int MAX_SPRAY_DURATION = 10000;      // Max: 10 seconds
const int MIN_SPRAY_DURATION = 1000;       // Min: 1 second
```

### Pin Configuration:
```cpp
const int PUMP_PIN = D1;        // GPIO5 - Change if using different pin
const int LED_PIN = D4;         // GPIO2 - Built-in LED
```

## Testing

### 1. Connect to ESP8266 WiFi
- Network Name: **SmartSprayer_AP**
- Password: **sprayer123**

### 2. Test via Web Browser
Open: `http://192.168.4.1`

You'll see a control panel with:
- Device status
- Total spray count
- Test spray button

### 3. Test via Command Line
```bash
# Simple test spray (2 seconds)
curl "http://192.168.4.1/trigger?spray=1"

# Spray with disease info
curl "http://192.168.4.1/trigger?spray=1&disease=Leaf_Blight&confidence=85&duration=5000"

# Check device status
curl "http://192.168.4.1/status"
```

### 4. Test with React App
1. Connect your phone/computer to **SmartSprayer_AP** WiFi
2. Update ESP URL in React app to: `http://192.168.4.1`
3. Upload a diseased plant image
4. Click "Analyze Plant"
5. Confirm spray when prompted
6. Watch Serial Monitor for spray logs!

## API Endpoints

### GET /
- **Description**: Web control panel
- **Response**: HTML page

### GET /trigger?spray=1
- **Description**: Trigger spray
- **Parameters**:
  - `spray=1` (required)
  - `disease=<name>` (optional)
  - `confidence=<0-100>` (optional)
  - `duration=<milliseconds>` (optional)
- **Example**: `/trigger?spray=1&disease=Leaf_Blight&confidence=85&duration=5000`

### GET /status
- **Description**: Get device status
- **Response**: JSON with spray count, uptime, etc.

### GET /health
- **Description**: Health check
- **Response**: "OK"

## Serial Monitor Output Example

When a spray is triggered:
```
╔════════════════════════════════════════╗
║       SPRAY COMMAND RECEIVED          ║
╚════════════════════════════════════════╝
🦠 Disease Detected: Tomato_Late_Blight
📊 Confidence: 87.5%
⏱️  Spray Duration: 5000 ms
🔢 Spray Count: 3
────────────────────────────────────────
💧 PUMP ACTIVATED - Spraying...
✓ PUMP DEACTIVATED - Spray complete
════════════════════════════════════════
```

## Troubleshooting

### ESP8266 won't upload:
- Hold **FLASH** button while clicking upload
- Check correct **Port** is selected
- Try different USB cable
- Reduce upload speed (Tools → Upload Speed → 115200)

### Can't connect to WiFi:
- Check SSID and password in code
- Make sure ESP8266 is powered on
- Look for "SmartSprayer_AP" in WiFi list
- Try restarting ESP8266

### Pump not working:
- Check relay wiring
- Verify relay LED lights up when spraying
- Test relay with multimeter
- Check pump power supply
- Verify PUMP_PIN is correct

### Serial Monitor shows garbage:
- Set baud rate to **115200**
- Check correct board is selected

## Safety Notes

⚠️ **Important Safety Information:**

1. **Electrical Safety**:
   - Never work on circuits while powered
   - Use appropriate power supply for your pump
   - Ensure proper insulation of connections

2. **Water Safety**:
   - Keep electronics away from water
   - Use waterproof enclosure for outdoor use
   - Ensure pump is rated for pesticide/water

3. **Chemical Safety**:
   - Use appropriate pesticides
   - Follow pesticide safety guidelines
   - Wear protective equipment

## Advanced Features

### Calculate Duration from Confidence:
The code includes a helper function to auto-calculate spray duration:

```cpp
int calculateSprayDuration(float confidencePercent) {
  int additionalTime = (MAX_SPRAY_DURATION - BASE_SPRAY_DURATION) * (confidencePercent / 100.0);
  int totalDuration = BASE_SPRAY_DURATION + additionalTime;
  return constrain(totalDuration, MIN_SPRAY_DURATION, MAX_SPRAY_DURATION);
}
```

Higher confidence = longer spray duration!

## Next Steps

1. ✅ Upload code to ESP8266
2. ✅ Test with Serial Monitor
3. ✅ Connect pump hardware
4. ✅ Test spray functionality
5. ✅ Connect React app
6. ✅ Test end-to-end system

---

**Need Help?** Check the Serial Monitor for detailed logs and error messages!
