from app.apk_detector import analyze_apk
from app.apk_detector import get_permission_risk_level
from app.apk_detector import calculate_permission_risk_score
from app.apk_detector import analyze_permissions
from app.apk_detector import extract_apk_metadata
import zipfile
from app.apk_detector import validate_apk, inspect_apk_structure


# Create a fake APK with the required files
with zipfile.ZipFile("valid_sample.apk", "w") as apk:
    apk.writestr("AndroidManifest.xml", "sample manifest")
    apk.writestr("classes.dex", "sample dex content")


# Test validation
print(validate_apk("valid_sample.apk"))
print(inspect_apk_structure("valid_sample.apk"))
print(extract_apk_metadata("F-Droid.apk"))
metadata = extract_apk_metadata("F-Droid.apk")

suspicious_permissions = analyze_permissions(metadata["permissions"])

print("\nSuspicious permissions:")
print(suspicious_permissions)
risk_score = calculate_permission_risk_score(metadata["permissions"])

print("\nAPK Permission Risk Score:", risk_score)
risk_level = get_permission_risk_level(risk_score)

print("APK Risk Level:", risk_level)
print("\nComplete APK Analysis:")
result = analyze_apk("F-Droid.apk")
print(result)
print("\nTesting invalid file:")

result = analyze_apk("test.txt")
print(result)
print("\nTesting corrupted APK:")

result = analyze_apk("bad.apk")
print(result)
with zipfile.ZipFile("missing_manifest.apk", "w") as apk:
    apk.writestr("classes.dex", "sample dex content")

print("\nTesting APK missing manifest:")
result = analyze_apk("missing_manifest.apk")
print(result)
with zipfile.ZipFile("missing_dex.apk", "w") as apk:
    apk.writestr("AndroidManifest.xml", "sample manifest")

print("\nTesting APK missing DEX:")
result = analyze_apk("missing_dex.apk")
print(result)