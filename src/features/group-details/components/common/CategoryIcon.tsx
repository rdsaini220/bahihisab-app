import { ColorValue } from 'react-native';
import React, { memo } from 'react';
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
import { useTheme } from '@/core/hooks/useTheme';

interface CategoryIconProps {
  icon?: string;
  iconType?: string;
  color?: string;
  size?: number;
}

type IconRenderer = (name: string, size: number, color: string) => React.ReactElement;

function createRenderer<Name extends string>(
  Component: React.ComponentType<{ name: Name; size?: number; color?: ColorValue }>,
  glyphs: Record<Name, number | string>
): IconRenderer {
  return (name, size, color) => {
    if (Object.prototype.hasOwnProperty.call(glyphs, name)) {
      return <Component name={name as Name} size={size} color={color} />;
    }
    return <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />;
  };
}

const ICON_FAMILIES: Record<string, IconRenderer> = {
  MaterialCommunityIcons: createRenderer(MaterialCommunityIcons, MaterialCommunityIcons.glyphMap),
  Ionicons: createRenderer(Ionicons, Ionicons.glyphMap),
  MaterialIcons: createRenderer(MaterialIcons, MaterialIcons.glyphMap),
  FontAwesome: createRenderer(FontAwesome, FontAwesome.glyphMap),
  FontAwesome5: createRenderer(FontAwesome5, FontAwesome5.glyphMap),
  Feather: createRenderer(Feather, Feather.glyphMap),
  AntDesign: createRenderer(AntDesign, AntDesign.glyphMap),
  Entypo: createRenderer(Entypo, Entypo.glyphMap),
  EvilIcons: createRenderer(EvilIcons, EvilIcons.glyphMap),
  Octicons: createRenderer(Octicons, Octicons.glyphMap),
  SimpleLineIcons: createRenderer(SimpleLineIcons, SimpleLineIcons.glyphMap),
  Zocial: createRenderer(Zocial, Zocial.glyphMap),
  Foundation: createRenderer(Foundation, Foundation.glyphMap),
};

/** Zero-hook icon glyph for high-frequency list rows where `color` is already resolved. */
export const CategoryIconGlyph = memo(
  ({ icon, iconType, color, size = 24 }: CategoryIconProps & { color: string }) => {
    const renderer =
      ICON_FAMILIES[iconType || 'MaterialCommunityIcons'] || ICON_FAMILIES.MaterialCommunityIcons;
    return renderer(icon || 'view-dashboard', size, color);
  }
);

CategoryIconGlyph.displayName = 'CategoryIconGlyph';

export const CategoryIcon = memo(({ icon, iconType, color, size = 24 }: CategoryIconProps) => {
  const { colors, isDark } = useTheme();
  const resolvedColor = color || (isDark ? colors.gray[200] : colors.gray[900]);
  return <CategoryIconGlyph icon={icon} iconType={iconType} color={resolvedColor} size={size} />;
});

CategoryIcon.displayName = 'CategoryIcon';
