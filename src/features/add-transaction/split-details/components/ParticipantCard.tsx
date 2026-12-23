import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { SplitParticipant } from '../../types';
import { cn } from '@/utils/cn';

interface ParticipantCardProps {
  member: SplitParticipant;
  isSelected: boolean;
  isSingleMember: boolean;
  onToggle: (id: string) => void;
  subtitle?: string;
  isRoundedCheck?: boolean;
  rightContent?: React.ReactNode;
}

export const ParticipantCard: React.FC<ParticipantCardProps> = ({
  member,
  isSelected,
  isSingleMember,
  onToggle,
  subtitle,
  isRoundedCheck,
  rightContent,
}) => {
  const mId = String(member.user_id || member.id);

  return (
    <View
      className={cn(
        'flex-row items-center relative px-3 py-3 rounded-md border mb-1.5 will-change-variable',
        isSelected ? 'bg-primary/5 border-primary/20 ' : 'bg-muted/90 border-transparent'
      )}
    >
      <TouchableOpacity disabled={isSingleMember} onPress={() => onToggle(mId)} className="flex-row items-center flex-1">
        <View className="relative mr-3">
          <Avatar source={typeof member.avatar === 'string' ? member.avatar : (member.avatar?.url || undefined)} name={member.name || undefined} size="md" className='border border-primary/30' />
          <View className={`absolute -bottom-1 -right-1 w-5 h-5 items-center justify-center ${isRoundedCheck ? 'rounded-full' : 'rounded-md'} border-2 border-background ${isSelected ? 'bg-primary' : 'bg-muted-foreground/20'}`}>
            {isSelected && <Ionicons name="checkmark" size={12} color="#fff" />}
          </View>
        </View>
        <View className="flex-1 ml-1">
          <Text numberOfLines={1} variant="default" size="p2" className={`font-bold truncate ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`}>{member.name || 'Unknown'}</Text>
          {subtitle && (
            <Text numberOfLines={1} variant="muted" size="l2" className="font-bold uppercase mt-0.5 text-muted-foreground truncate">{subtitle}</Text>
          )}
        </View>
      </TouchableOpacity>
      {isSelected && rightContent && (
        <View className="min-w-[80px]">
          {rightContent}
        </View>
      )}
    </View>
  );
};
