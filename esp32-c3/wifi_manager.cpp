#include "wifi_manager.h"

#include "secrets.h"

void initWifi()
{
  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

void blockUntilConnected()
{
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
  }
}

bool isWifiConnected()
{
  return WiFi.status() == WL_CONNECTED;
}

WiFiClientSecure getWifiClient()
{
  WiFiClientSecure client;
  client.setInsecure(); // lol

  return client;
}
