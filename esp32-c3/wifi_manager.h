#pragma once

#include <WiFi.h>
#include <WiFiClientSecure.h>

void initWifi();

void blockUntilConnected();

bool isWifiConnected();

WiFiClientSecure getWifiClient();
