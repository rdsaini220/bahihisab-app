import {
    MaterialCommunityIcons,
    Ionicons,
    MaterialIcons,
    FontAwesome,
    FontAwesome5,
    Feather,
    AntDesign,
    Entypo,
    EvilIcons,
    Octicons,
    SimpleLineIcons,
    Zocial,
    Foundation,
} from '@expo/vector-icons';
import React from 'react';

const ICON_FAMILIES: Record<string, any> = {
    MaterialCommunityIcons,
    Ionicons,
    MaterialIcons,
    FontAwesome,
    FontAwesome5,
    Feather,
    AntDesign,
    Entypo,
    EvilIcons,
    Octicons,
    SimpleLineIcons,
    Zocial,
    Foundation,
};

interface CategoryIconProps {
    icon?: string;
    iconType?: string;
    color?: string;
    size?: number;
}

export function CategoryIcon({ icon, iconType, color, size = 24 }: CategoryIconProps) {
    const defaultColor = color || '#121212';

    // Map the iconType to the actual expo vector icon set dynamically
    if (iconType && ICON_FAMILIES[iconType]) {
        const IconComponent = ICON_FAMILIES[iconType];
        if (IconComponent && icon) {
            const iconName = icon as React.ComponentProps<typeof IconComponent>['name'];
            return <IconComponent name={iconName} size={size} color={defaultColor} />;
        }
    }

    // Default icon if nothing matched or type wasn't provided well
    const FallbackIcon = MaterialCommunityIcons;
    const fallbackName = (icon || "help-circle-outline") as React.ComponentProps<typeof FallbackIcon>['name'];
    return <FallbackIcon name={fallbackName} size={size} color={defaultColor} />;
}
