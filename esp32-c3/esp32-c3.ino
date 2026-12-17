#include "wifi_manager.h"
#include "http_request.h"

const int debugPin = 8;
constexpr int idleDelay = 5 * 1000 * 60; // 5min

void setDebugLedState(bool turnOn) {
  digitalWrite(debugPin, !turnOn); // State inverted on GPIO8
}

void setup() {
  pinMode(debugPin, OUTPUT);
  setDebugLedState(true);

  Serial.begin(115200);
  delay(500);

  initWifi();
  blockUntilConnected();
  setDebugLedState(false);
}

void loop()
{
  delay(idleDelay);

  if(!isWifiConnected()) {
    WiFi.reconnect();
    return;
  }

  sendHeartbeat();
}
