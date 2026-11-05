def extract_registered_domain(hostname):
    if not hostname:
        return None
    hostname = hostname.lower()
    host_parts = hostname.split(".")
    if len(host_parts) < 2:
        return None
    return '.'.join(host_parts[-2:])