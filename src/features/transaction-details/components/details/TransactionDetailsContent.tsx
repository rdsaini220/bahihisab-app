import React, { useState, useEffect, useCallback } from 'react';
import { View, TouchableOpacity, ActivityIndicator, RefreshControlProps } from 'react-native';
import { Image } from 'expo-image';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { TransactionDetail } from '@/types/transactions';
import { ImageResponse } from '@/types/common';

import { ReceiptHeader } from './receipt/ReceiptHeader';
import { ReceiptDivider } from './receipt/ReceiptDivider';
import { ReceiptBreakdown } from './receipt/ReceiptBreakdown';
import { ReceiptTotal } from './receipt/ReceiptTotal';
import { ReceiptFooter } from './receipt/ReceiptFooter';
import { Text } from '@/components/ui/atoms/Text';
import { useImageViewerStore } from '@/core/store/imageViewer.store';
import { format } from 'date-fns';
import { useAttachmentUrl } from '@/core/hooks/useImageUpload';

interface AttachmentThumbnailProps {
  attachment: ImageResponse;
  onUrlResolved: (id: string, url: string) => void;
  onPress: () => void;
}

const AttachmentThumbnail = ({ attachment, onUrlResolved, onPress }: AttachmentThumbnailProps) => {
  const isPrivate = !attachment.is_public && !attachment.url;
  const { data, isLoading } = useAttachmentUrl(isPrivate ? attachment.id : undefined);
  
  const finalUrl = isPrivate ? data?.url : attachment.url;

  useEffect(() => {
    if (finalUrl) {
      onUrlResolved(attachment.id, finalUrl);
    }
  }, [finalUrl, attachment.id, onUrlResolved]);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isLoading}
      className="border border-border/50 bg-muted/50 rounded-lg overflow-hidden justify-center items-center"
      style={{ width: 80, height: 80 }}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#888" />
      ) : (
        <Image
          source={{ uri: finalUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
      )}
    </TouchableOpacity>
  );
};

interface TransactionDetailsContentProps {
  transaction: TransactionDetail;
  myId: string;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

export const TransactionDetailsContent = ({
  transaction,
  myId,
  refreshControl,
}: TransactionDetailsContentProps) => {
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  const handleUrlResolved = useCallback((id: string, url: string) => {
    setResolvedUrls(prev => {
      if (prev[id] === url) return prev;
      return { ...prev, [id]: url };
    });
  }, []);

  return (
    <ScrollContainer className='bg-muted' hasTabNavigation={false} refreshControl={refreshControl}>
      {/* Success Status Header */}
      {transaction?.created_at ? (
        <View className="items-center mt-5 mb-1 px-4">
          <Text size="l2" className="text-muted-foreground">
            Created at:{' '}
            {(() => {
              try {
                const d = new Date(transaction.created_at);
                return isNaN(d.getTime()) ? '' : format(d, 'MMMM dd, yyyy • hh:mm a');
              } catch {
                return '';
              }
            })()}
          </Text>
        </View>
      ) : null}

      {/* Premium Receipt Card */}
      <View className="bg-card relative rounded-md shadow-sm mb-6 overflow-hidden">
        <ReceiptHeader transaction={transaction} />
        <ReceiptDivider />
        <View className="px-6 pt-4 relative">
          {/* Background Watermark anchored below divider */}
          <View className="absolute -top-4 left-0 right-0 items-center opacity-5 pointer-events-none pt-4">
            <Image
              source={require('@/assets/logo/logo.png')}
              style={{ width: 220, height: 220 }}
              contentFit="contain"
            />
          </View>
          <ReceiptBreakdown transaction={transaction} myId={myId} />
          <ReceiptTotal transaction={transaction} />
        </View>
        <ReceiptFooter transaction={transaction} myId={myId} />
      </View>

      <View className='flex-1'>
        {/* Receipts Section */}
        {transaction.attachments && transaction.attachments.length > 0 && (
          <View className="mb-6 px-2">
            <Text size="l2" className="text-muted-foreground font-bold mb-3 uppercase tracking-widest">Attached Receipts</Text>
            <View className="flex-row flex-wrap gap-3">
              {transaction.attachments.map((attachment, index) => (
                <AttachmentThumbnail
                  key={attachment.id}
                  attachment={attachment}
                  onUrlResolved={handleUrlResolved}
                  onPress={() => {
                    const allUrls = transaction.attachments!.map(a => resolvedUrls[a.id] || a.url);
                    useImageViewerStore.getState().open(allUrls, index);
                  }}
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollContainer>
  );
};
