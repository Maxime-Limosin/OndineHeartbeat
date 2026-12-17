#pragma once

#include <HTTPClient.h>

void sendHeartbeat();
void configureHeartbeatHttpClient(HTTPClient &http);
