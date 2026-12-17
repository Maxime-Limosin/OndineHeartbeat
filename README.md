# OndineHeartbeat
ESP32-C3 based power outage monitor.

An **ESP32-C3** plugged into mains power regularly sends a *heartbeat* to a Cloudflare Worker. When the Worker stops receiving heartbeats for too long, it assumes the power is out and sends a push notification to phones through [ntfy.sh](https://ntfy.sh). When the first heartbeat comes back, a second notification reports that power is restored.

```mermaid
flowchart LR
    ESP[ESP32-C3] -- "POST /heartbeat<br/>every 5 min" --> W

    subgraph CF[Cloudflare]
        W[Worker]
        KV[(KV<br/>lastSeen, online)]
        CRON[Cron<br/>every 5 min]
        W <--> KV
        CRON -- "scheduled()" --> W
    end

    W -- "POST (offline / back online)" --> NTFY[ntfy.sh]
    NTFY -- push --> P1[Phone 1]
    NTFY -- push --> P2[Phone 2]
```

The router's Wi-Fi is turned off from 11 pm to 7 am (Paris time), so no alert is sent during that window, and the overnight silence is ignored in the morning.

## ESP32-C3

### How it works

1. On boot, the LED (GPIO8, active-low) turns on while connecting to Wi-Fi, then turns off once connected.
2. Every 5 minutes, the ESP32 sends an HTTPS `POST /heartbeat` request to the Worker with an `Authorization: Bearer <DEVICE_TOKEN>` header. The request body is empty.
3. When Wi-Fi is lost (overnight, for example), the driver's auto-reconnect takes over, with a `WiFi.reconnect()` fallback on every cycle.

### Credentials

Copy `esp32-c3/secrets_exemple.h` to `esp32-c3/secrets.h` and fill in the values:

```cpp
constexpr const char* WIFI_SSID     = "wifi-name";
constexpr const char* WIFI_PASSWORD = "wifi-password";
constexpr const char* HEARTBEAT_URL = "https://<worker>.workers.dev/heartbeat";
constexpr const char* DEVICE_TOKEN  = "<same value as the Worker's DEVICE_TOKEN secret>";
```

`secrets.h` is ignored by Git. If it is missing, compilation fails with an explicit message.

### Uploading the firmware

**Prerequisites**

1. Install the [Arduino IDE](https://www.arduino.cc/en/software).
2. *File → Preferences → Additional boards manager URLs*: add
   `https://espressif.github.io/arduino-esp32/package_esp32_index.json`
3. *Tools → Board → Boards Manager*: install esp32 (Espressif Systems).

**Board settings (*Tools* menu)**

| Setting | Value |
|---|---|
| Board | ESP32C3 Dev Module |
| USB CDC On Boot | Enabled (otherwise nothing shows in the serial monitor) |

**Upload**

If the upload fails or the port disappears: hold BOOT, press RST, release BOOT, then upload again.


## Cloudflare Worker

### How it works

- **`POST /heartbeat`**: checks the token, stores `{ lastSeen, online: true }` in KV, and sends 🔋 if the device was marked offline.
- Cron every 5 min ( function `scheduled`): outside quiet hours, if the last heartbeat is older than **30 min**, marks the device offline and sends 🪫. The delay is counted from 7:00 am at the earliest, so the overnight Wi-Fi outage is ignored.
- Times are computed in Paris time (`Intl`, `Europe/Paris` time zone), daylight saving time included.

### Deployment

The Worker is managed from the Cloudflare dashboard (*Workers & Pages*). Add the four files from `worker/` in the editor (*Edit code*), then click **Deploy**.

### KV storage

KV (*Key-Value*) keeps the device state between runs of the Worker, which is stateless.

1. *Storage & databases → KV → Create*: name the namespace (e.g. `ondine_idle`), location **Standard**.
2. On the Worker: *Settings → Bindings → Add binding → KV namespace*
   - **Variable name**: `HEARTBEAT_KV`
   - **KV namespace**: the one created in step 1

The stored value (key `state`) can be viewed from the namespace page.

### Cron Trigger

On the Worker: *Settings → Triggers → Cron Triggers → Add*

```
*/5 * * * *
```

The alert is therefore sent 30 to 35 minutes after the last heartbeat. Cloudflare crons run in UTC, but quiet hours are handled in the code in Paris time.

### Secrets

On the Worker: *Settings → Variables and Secrets → Add*, with type **Secret**:

| Name | Value |
|---|---|
| `DEVICE_TOKEN` | Token shared with the ESP32 (see below) |
| `NTFY_TOPIC` | ntfy access token (`tk_...`) |

### Logs

**Observability** tab of the Worker. Heartbeats and cron runs show up there with their `console.info` output.

## ntfy.sh

### Account and token

An account is required: without one, the daily message quota is counted per IP address, and Cloudflare's outgoing IPs are shared with many other users (error `429 daily message quota reached`).

1. Create a free account on [ntfy.sh](https://ntfy.sh) (*Sign up*).
2. *Account → Access tokens*: create a token and store it in the Worker's `NTFY_TOKEN` secret.

### Topic

Pick a **long, random** name (e.g. `42azerty`): anyone who knows the name can read and publish to the topic. Store it in the Worker's `NTFY_TOPIC` secret.

### Phones

On each phone that should receive alerts:

1. Install the **ntfy** app (Play Store, F-Droid or App Store).
2. **+ → Subscribe to topic**, enter the topic name, server `ntfy.sh`.
3. Android: enable *Instant delivery* and disable battery optimization for the app.

Any number of phones can subscribe to the same topic. Messages are also visible at `https://ntfy.sh/<topic>`.

### Testing

```bash
curl -H "Authorization: Bearer tk_..." -d "Ondine test" ntfy.sh/<topic>
```

Every subscribed phone should receive the notification within a second.