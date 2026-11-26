from androguard.core.apk import APK
import os
import zipfile
SUSPICIOUS_PERMISSIONS = {
    "android.permission.READ_SMS": "Can read SMS messages",
    "android.permission.SEND_SMS": "Can send SMS messages",
    "android.permission.RECEIVE_SMS": "Can receive SMS messages",
    "android.permission.READ_CONTACTS": "Can access contacts",
    "android.permission.RECORD_AUDIO": "Can record audio",
    "android.permission.CAMERA": "Can access the camera",
    "android.permission.REQUEST_INSTALL_PACKAGES": "Can request installation of other apps",
    "android.permission.MANAGE_EXTERNAL_STORAGE": "Can access extensive storage",
    "android.permission.SYSTEM_ALERT_WINDOW": "Can display overlays over other apps",
    "android.permission.ACCESS_FINE_LOCATION": "Can access precise location",
    "android.permission.READ_CALL_LOG": "Can read call history",
    "android.permission.WRITE_CALL_LOG": "Can modify call history",
}
PERMISSION_WEIGHTS = {
    "android.permission.SEND_SMS": 20,
    "android.permission.READ_SMS": 20,
    "android.permission.RECEIVE_SMS": 15,
    "android.permission.REQUEST_INSTALL_PACKAGES": 10,
    "android.permission.MANAGE_EXTERNAL_STORAGE": 10,
    "android.permission.RECORD_AUDIO": 10,
    "android.permission.CAMERA": 5,
    "android.permission.READ_CONTACTS": 10,
    "android.permission.READ_CALL_LOG": 15,
    "android.permission.WRITE_CALL_LOG": 10,
    "android.permission.SYSTEM_ALERT_WINDOW": 15,
    "android.permission.ACCESS_FINE_LOCATION": 10,
}
COMBINATION_RULES = [
    {
        "permissions": {
            "android.permission.READ_SMS",
            "android.permission.RECEIVE_SMS",
        },
        "bonus": 15,
        "reason": "Can receive and read SMS messages, which could expose one-time passwords",
    },
    {
        "permissions": {
            "android.permission.READ_SMS",
            "android.permission.SYSTEM_ALERT_WINDOW",
        },
        "bonus": 15,
        "reason": "Can read SMS messages and draw over other apps, which can be used to capture codes",
    },
    {
        "permissions": {
            "android.permission.SEND_SMS",
            "android.permission.READ_CONTACTS",
        },
        "bonus": 10,
        "reason": "Can read contacts and send SMS messages, which could be used to spread scam messages",
    },
    {
        "permissions": {
            "android.permission.SEND_SMS",
            "android.permission.READ_SMS",
        },
        "bonus": 10,
        "reason": "Can read SMS messages and send texts, which could be used to intercept and relay codes",
    },
    {
        "permissions": {
            "android.permission.SYSTEM_ALERT_WINDOW",
            "android.permission.REQUEST_INSTALL_PACKAGES",
        },
        "bonus": 20,
        "reason": "Can draw over other apps and request app installs, which could be used to trick users during installation",
    },
    {
        "permissions": {
            "android.permission.RECORD_AUDIO",
            "android.permission.CAMERA",
        },
        "bonus": 5,
        "reason": "Can record audio and use the camera, which is common in calling apps but also useful for surveillance",
    },
    {
        "permissions": {
            "android.permission.READ_CALL_LOG",
            "android.permission.WRITE_CALL_LOG",
        },
        "bonus": 5,
        "reason": "Can read and modify call history",
    },
    {
        "permissions": {
            "android.permission.REQUEST_INSTALL_PACKAGES",
            "android.permission.MANAGE_EXTERNAL_STORAGE",
        },
        "bonus": 10,
        "reason": "Can access broad storage and request app installs, which is also how legitimate app stores work",
    },
]
def analyze_permissions(permissions):
    suspicious = []

    for permission in permissions:
        if permission in SUSPICIOUS_PERMISSIONS:
            suspicious.append({
                "permission": permission,
                "reason": SUSPICIOUS_PERMISSIONS[permission]
            })

    return suspicious
def find_combination_matches(permissions):
    permission_set = set(permissions)
    matches = []

    for rule in COMBINATION_RULES:
        if rule["permissions"].issubset(permission_set):
            matches.append({
                "permissions": sorted(rule["permissions"]),
                "bonus": rule["bonus"],
                "reason": rule["reason"],
            })

    return matches
def calculate_permission_risk_score(permissions):
    score = 0

    for permission in permissions:
        score += PERMISSION_WEIGHTS.get(permission, 0)

    for match in find_combination_matches(permissions):
        score += match["bonus"]

    return min(score, 100)
def validate_apk(file_path):
    if not os.path.exists(file_path):
        return False, "File does not exist"
    
    if os.path.getsize(file_path) > 100 * 1024 * 1024:
        return False, "APK file exceeds the 100 MB size limit"

    if not file_path.lower().endswith(".apk"):
        return False, "File is not an APK"

    if not zipfile.is_zipfile(file_path):
        return False, "Invalid APK file"

    return True, "Valid APK file"
def get_permission_risk_level(score):
    if score < 30:
        return "Low"
    elif score < 60:
        return "Medium"
    else:
        return "High"
def inspect_apk_structure(file_path):
    try:
        with zipfile.ZipFile(file_path, "r") as apk:
            files = apk.namelist()

            has_manifest = "AndroidManifest.xml" in files
            has_dex = any(name.endswith(".dex") for name in files)

            if has_manifest and has_dex:
                return True, "APK structure looks valid"

            if not has_manifest:
                return False, "AndroidManifest.xml is missing"

            if not has_dex:
                return False, "DEX file is missing"

            return False, "Invalid APK structure"

    except (zipfile.BadZipFile, OSError):
        return False, "Unable to inspect APK structure. The file may be corrupted."
def extract_apk_metadata(file_path):
    apk = APK(file_path)

    metadata = {
        "package_name": apk.get_package(),
        "app_name": apk.get_app_name(),
        "version_name": apk.get_androidversion_name(),
        "version_code": apk.get_androidversion_code(),
        "permissions": apk.get_permissions()
    }

    return metadata
def analyze_apk(file_path):
    is_valid, validation_message = validate_apk(file_path)

    if not is_valid:
        return {
            "success": False,
            "error": validation_message
        }

    is_valid_structure, structure_message = inspect_apk_structure(file_path)

    if not is_valid_structure:
        return {
            "success": False,
            "error": structure_message
        }

    try:
      metadata = extract_apk_metadata(file_path)
    except Exception:
      return {
          "success": False,
          "error": "Unable to analyze APK metadata. The APK may be malformed or unsupported."
      }

    suspicious_permissions = analyze_permissions(
        metadata["permissions"]
    )

    risk_score = calculate_permission_risk_score(
        metadata["permissions"]
    )

    risk_level = get_permission_risk_level(risk_score)

    combination_matches = find_combination_matches(
        metadata["permissions"]
    )

    return {
        "success": True,
        "metadata": metadata,
        "suspicious_permissions": suspicious_permissions,
        "combination_matches": combination_matches,
        "risk_score": risk_score,
        "risk_level": risk_level
    }