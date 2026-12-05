# Network diagnostics

## Identify the affected path

1. Identify which app, destination, and environment are slow. A browser download on the Mac, a VPN transfer, and a download inside a guest can take different paths.
2. Use `route -n get default` for the IPv4 baseline and `route -n get <destination-ip>` for the affected destination. Map the reported interface to hardware with `networksetup -listallhardwareports`. Use `system_profiler SPAirPortDataType` for the active Wi-Fi link when relevant.
3. Check `scutil --dns` for domain-specific and interface-scoped resolvers, `scutil --proxy` for system proxy settings, and the affected process's proxy configuration. A shell test may use different proxy settings from a GUI app.
4. Sample per-process byte deltas with `nettop -P -L 2 -s 3 -d -x -J bytes_in,bytes_out`. Use the second sample and divide the byte delta by the sample interval for bytes per second.

## Compare throughput on the same path

- Use `networkQuality -s` to measure host upload and download sequentially. Treat this as a host baseline. It can differ from the throughput of a single application download. Convert Mbps to MB/s by dividing by eight.
- Measure a sufficiently large download from the affected endpoint when possible. Repeat against the same URL with `curl -4` and `curl -6` if both families are available. Check the exit status, response status, byte count, and elapsed time before comparing single-connection or parallel results.

```sh
curl -4 --fail --silent --show-error --location --output /dev/null \
  --write-out 'HTTP %{http_code}, %{size_download} B in %{time_total} s, %{speed_download} B/s\n' \
  "$url"
```

## Isolate Android Emulator downloads

- Select the instance with `adb devices -l`, then run `adb -s "$serial" shell ip route get "$destination_ip"` to identify the guest interface. Compare the same download on the Mac and inside the guest. A temporary HTTP server on the Mac's loopback interface, reachable from the guest at `10.0.2.2`, can isolate the guest path from the internet.
- If the guest lacks `curl` and `wget`, serve a known-size file over HTTP and use guest `nc`. Verify the full response body arrived and time the transfer through the last body byte. A delay used to keep `nc` input open can inflate the enclosing command's elapsed time.
- If virtual Wi-Fi (`wlan0`) is slow, switching the selected emulator off Wi-Fi is a reversible comparison. It interrupts active connections. After `adb -s "$serial" shell svc wifi disable`, verify the route again and rerun the same download. Restore Wi-Fi with `adb -s "$serial" shell svc wifi enable`.
- On Android Emulator 37.3.10 with API 35, switching from `wlan0` to `eth0` improved single-connection throughput. The startup flag `-feature -Wifi` left virtual Wi-Fi active in that setup. Report synthetic throughput and in-app throughput as separate measurements. Android may apply the app's mobile-data policy after the switch.

[Android Emulator network address space](https://developer.android.com/studio/run/emulator-networking-address) · [Android Debug Bridge](https://developer.android.com/tools/adb)
