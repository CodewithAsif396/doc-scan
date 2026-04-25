import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, StatusBar, Alert, ActivityIndicator, Dimensions,
  Share,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';

import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { DocumentAPI, ExportAPI, Document, DocumentPage, BASE_URL } from '../utils/api';

const { width } = Dimensions.get('window');
const PAGE_WIDTH = width * 0.72;
const PAGE_HEIGHT = PAGE_WIDTH * 1.414; // A4 ratio

interface Props {
  navigation: any;
  route: { params: { docId: string; fresh?: boolean } };
}

const PageCard = ({
  page, index, onDelete,
}: { page: DocumentPage; index: number; onDelete: () => void }) => {
  const imgUrl = page.processed_url || page.image_url;
  const fullUrl = imgUrl.startsWith('http') ? imgUrl : BASE_URL + imgUrl;

  return (
    <Animatable.View animation="fadeInRight" delay={index * 60} style={styles.pageCard}>
      <Image
        source={{ uri: fullUrl }}
        style={styles.pageImage}
        resizeMode="cover"
      />
      <View style={styles.pageOverlay}>
        <View style={styles.pageBadge}>
          <Text style={styles.pageBadgeText}>{index + 1}</Text>
        </View>
        <TouchableOpacity onPress={onDelete} style={styles.pageDeleteBtn}>
          <Icon name="trash-can-outline" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
    </Animatable.View>
  );
};

export const DocumentScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { docId } = route.params;

  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchDoc = useCallback(async () => {
    try {
      const d = await DocumentAPI.get(docId);
      setDoc(d);
    } catch {
      Alert.alert('Error', 'Failed to load document');
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => { fetchDoc(); }, [fetchDoc]);

  const handleDeletePage = (page: DocumentPage) => {
    Alert.alert('Delete Page', 'Remove this page?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await DocumentAPI.deletePage(docId, page.id);
          fetchDoc();
        },
      },
    ]);
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const pdfUrl = ExportAPI.getPDFUrl(docId);
      await Share.share({ url: pdfUrl, title: doc?.name });
    } catch {
      Alert.alert('Export', 'PDF export requires a file viewer app');
    } finally {
      setExporting(false);
    }
  };

  const handleOCR = () => {
    if (doc?.pages.length) {
      // Extract file_id from URL
      const url = doc.pages[0].processed_url || doc.pages[0].image_url;
      const filename = url.split('/').pop() || '';
      const fileId = filename.split('_')[0];
      navigation.navigate('OCR', { fileId });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!doc) return null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{doc.name}</Text>
          <Text style={styles.headerSub}>
            {doc.pages.length} page{doc.pages.length !== 1 ? 's' : ''} · {format(new Date(doc.updated_at), 'MMM d, yyyy')}
          </Text>
        </View>
        <TouchableOpacity style={styles.headerBtn}>
          <Icon name="dots-vertical" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Pages */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {doc.pages.length === 0 ? (
          <View style={styles.emptyPages}>
            <Icon name="file-plus-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No pages yet</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pageList}>
            {doc.pages.map((page, i) => (
              <PageCard
                key={page.id}
                page={page}
                index={i}
                onDelete={() => handleDeletePage(page)}
              />
            ))}
            {/* Add page card */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Camera')}
              style={styles.addPageCard}>
              <View style={styles.addPageInner}>
                <Icon name="plus" size={32} color={Colors.primary} />
                <Text style={styles.addPageText}>Add Page</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* Info card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Icon name="calendar-outline" size={16} color={Colors.textMuted} />
            <Text style={styles.infoLabel}>Created</Text>
            <Text style={styles.infoValue}>{format(new Date(doc.created_at), 'MMM d, yyyy · HH:mm')}</Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="file-multiple-outline" size={16} color={Colors.textMuted} />
            <Text style={styles.infoLabel}>Pages</Text>
            <Text style={styles.infoValue}>{doc.pages.length}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Action bar */}
      <View style={[styles.actionBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.actionItem} onPress={handleOCR}>
          <View style={styles.actionIcon}>
            <Icon name="text-recognition" size={22} color={Colors.accent} />
          </View>
          <Text style={styles.actionLabel}>Extract Text</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportPDF}
          disabled={exporting}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.exportGradient}>
            {exporting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Icon name="file-pdf-box" size={22} color="#fff" />
                <Text style={styles.exportText}>Export PDF</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionIcon}>
            <Icon name="share-variant-outline" size={22} color={Colors.textSecondary} />
          </View>
          <Text style={styles.actionLabel}>Share</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1 },
  headerTitle: { ...Typography.h3 },
  headerSub: { ...Typography.bodySmall, marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 20 },
  pageList: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 16,
    alignItems: 'flex-start',
  },
  pageCard: {
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pageImage: {
    width: '100%',
    height: '100%',
  },
  pageOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    padding: 10,
  },
  pageBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pageBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  pageDeleteBtn: {
    alignSelf: 'flex-end',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(239,68,68,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPageCard: {
    width: PAGE_WIDTH * 0.5,
    height: PAGE_HEIGHT,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  addPageInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addPageText: { color: Colors.primary, fontSize: 13, fontWeight: '600' },
  emptyPages: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: { ...Typography.bodySmall },
  infoCard: {
    marginHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoLabel: { ...Typography.bodySmall, flex: 1 },
  infoValue: { ...Typography.bodySmall, color: Colors.textPrimary },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  actionItem: { flex: 1, alignItems: 'center', gap: 4 },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionLabel: { ...Typography.caption, fontSize: 11 },
  exportBtn: { flex: 2, borderRadius: 14, overflow: 'hidden' },
  exportGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  exportText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
