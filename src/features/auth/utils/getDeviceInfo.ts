import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { getAppVersion } from '@/features/app-update/utils/appVersion';
import { notificationService } from '@/core/services/notification.service';

export const getDeviceInfo = async () => {
    const osName = Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : String(Platform.OS);
    const osVersion = Device.osVersion || String(Platform.Version || '');

    // Model Name Fallback
    const modelName = Device.modelName || (Platform.OS === 'ios' ? 'Apple Device' : 'Android Device');
    const deviceName = Device.deviceName ? `${Device.deviceName} (${modelName})` : modelName;

    const appVersion = getAppVersion(false);
    const buildNumber = Application.nativeBuildVersion || '1';

    const fcmToken = await notificationService.getFCMToken();

    return {
        user_agent: `BahiHisab/${appVersion} (${osName} ${osVersion}; ${modelName})`,
        device_id: Platform.OS === 'android' ? Application.getAndroidId() : null,
        device_name: deviceName,
        os: osName,
        os_version: osVersion,
        app_version: appVersion,
        build_number: buildNumber,
        fcm_token: fcmToken,
        platform: 'mobile',
        browser: 'Mobile App'
    };
};