import * as React from 'react';
import { useState } from 'react';
import { View } from 'react-native';
import { Eye, Share2 } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/lib/i18n';
import * as pdfService from '@/services/pdf.service';

interface PdfActionButtonsProps {
  onGenerate: () => Promise<string>;
  shareDialogTitle?: string;
}

export function PdfActionButtons({ onGenerate, shareDialogTitle }: PdfActionButtonsProps) {
  const { t } = useTranslation();
  const [viewLoading, setViewLoading] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  return (
    <View className="flex-row gap-3 mt-4">
      <Button
        variant="outline"
        className="flex-1 h-12 rounded-2xl border-border"
        loading={viewLoading}
        disabled={shareLoading}
        onPress={async () => {
          setViewLoading(true);
          try {
            const uri = await onGenerate();
            await pdfService.viewPDF(uri);
          } finally {
            setViewLoading(false);
          }
        }}
      >
        <View className="flex-row items-center justify-center gap-2">
          <Icon as={Eye} size={16} className="text-muted-foreground" />
          <Text className="text-sm font-bold text-foreground">{t('common.view') || 'View'}</Text>
        </View>
      </Button>

      <Button
        variant="default"
        className="flex-1 h-12 rounded-2xl border-border"
        loading={shareLoading}
        disabled={viewLoading}
        onPress={async () => {
          setShareLoading(true);
          try {
            const uri = await onGenerate();
            await pdfService.sharePDF(uri, shareDialogTitle || t('reports.reportPdfTitle'));
          } finally {
            setShareLoading(false);
          }
        }}
      >
        <View className="flex-row items-center justify-center gap-2">
          <Icon as={Share2} size={16} className="text-white" />
          <Text className="text-sm font-bold text-white">{t('common.share') || 'Share'}</Text>
        </View>
      </Button>
    </View>
  );
}
