# Network diagnostics

## Identify the affected path

Follow these steps to locate the slow path.

1. Confirm which app, destination, and environment are slow. Browser downloads, VPN transfers, and container or VM traffic can use different paths.
2. Run `route -n get default` for the IPv4 baseline and `route -n get <destination-ip>` for the target. Map the interface name to hardware with `networksetup -listallhardwareports`. Run `system_profiler SPAirPortDataType` when the Wi-Fi link matters.
3. Run `scutil --dns` to inspect domain-specific and interface-scoped resolvers. Run `scutil --proxy` to inspect system proxy settings, and check the affected process proxy settings separately. CLI tests often use a different proxy than GUI apps.
4. Run `nettop -P -L 2 -s 3 -d -x -J bytes_in,bytes_out` to sample per-process byte deltas. Read the second sample and divide each delta by `3` to get bytes per second.

## Measure host baseline throughput

Use these commands to establish a baseline on the Mac itself.

- Run `networkQuality -s` for sequential host upload and download throughput. Divide Mbps by `8` to get MB per second. Treat this result as a host baseline, not guaranteed single-connection app throughput.
- When both IPv4 and IPv6 are available, test the same URL with `curl -4` and `curl -6`.
