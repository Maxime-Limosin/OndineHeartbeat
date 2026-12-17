#include "http_request.h"

#include "wifi_manager.h"
#include "secrets.h"

void sendHeartbeat()
{
  auto wifiClient = getWifiClient();
  HTTPClient httpClient;

  if (!httpClient.begin(wifiClient, HEARTBEAT_URL)) {
    return; 
  }

  configureHeartbeatHttpClient(httpClient);
  httpClient.POST("");

  httpClient.end();
}

void configureHeartbeatHttpClient(HTTPClient &http) {
  const int workerTimeout = 5000;

  http.setTimeout(workerTimeout);
  http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);
}
