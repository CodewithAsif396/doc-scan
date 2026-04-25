import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, StatusBar, Alert, ActivityIndicator, Dimensions,
  TextInput,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { ScanAPI, DocumentAPI, BASE_URL, UploadResult } from '../utils/api';

const { width } = Dimensions.get('window');

const FILTERS = [
  { id: 'original', label: 'Original', icon: 'image', color: Colors.filterColor },
  { id: 'magic', label: 'Magic', icon: 'auto-fix', color: Colors.filterMagic },
  { id: 'bw', label: 'B&W', icon: 'contrast-circle', color: Colors.filterBW },
  { id: 'grayscale', label: 'Gray', icon: 'gradient-vertical', color: Colors.filterGray },
  { id: 'enhance', label: 'Enhance', icon: 'brightness-5', color: Colors.filterSharpen },
  { id: 'sharpen', label: 'Sharpen', icon: 'star-four-points', color: Colors.accent },
];

interface Props {
  navigation: any;
  route: { params: { uploadResult: UploadResult; uri: string } };
}

const FilterItem = ({
  filter, active, onPress,
}: { filter: typeof FILTERS[0]; active: boolean; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.filterItem}>
    <View style={[
      styles.filterIconWrap,
      active && { borderColor: filter.color, backgroundColor: `${filter.color}22` },
    ]}>
      <Icon name={filter.icon} size={22} color={active ? filter.color : Colors.textMuted} />
    </View>
    <Text style={[styles.filterLabel, active && { color: filter.color }]}>
      {filter.label}
    </Text>
    {active && <View style={[styles.filterDot, { backgroundColor: filter.color }]} />}
  </TouchableOpacity>
);

export const EditScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { uploadResult, uri } = route.params;

  const [activeFilter, setActiveFilter] = useState('original');
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [docName, setDocName] = useState('Document ' + new Date().toLocaleDateString());
  const [corners] = useState(uploadResult.corners.corners);

  const handleFilterSelect = useCallback(async (filterId: string) => {
    setActiveFilter(filterId);
    setProcessing(true);
    try {
      const result = await ScanAPI.processImage(
        uploadResult.file_id,
        filterId,
        uploadResult.corners.detected ? corners : undefined,
      );
      setProcessedUrl(BASE_URL + result.processed_url);
    } catch {
      Alert.alert('Error', 'Failed to apply filter');
    } finally {
      setProcessing(false);
    }
  }, [uploadResult, corners]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Create document
      const doc = await DocumentAPI.create(docName);
      // Add page
      await DocumentAPI.addPage(
        doc.id,
        BASE_URL + uploadResult.image_url,
        processedUrl || BASE_URL + uploadResult.image_url,
        activeFilter,
      );
      navigation.replace('Document', { docId: doc.id, fresh: true });
    } catch {
      Alert.alert('Error', 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const displayUri = processedUrl || `file://${uri.replace('file://', '')}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Scan</Text>
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Icon name="check" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Document name input */}
      <View style={styles.nameRow}>
        <Icon name="file-document-edit-outline" size={18} color={Colors.textMuted} />
        <TextInput
          value={docName}
          onChangeText={setDocName}
          style={styles.nameInput}
          placeholderTextColor={Colors.textMuted}
          selectionColor={Colors.primary}
        />
      </View>

      {/* Preview */}
      <View style={styles.previewContainer}>
        {processing && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator color={Colors.accent} size="large" />
            <Text style={styles.processingText}>Applying filter...</Text>
          </View>
        )}
        <Image
          source={{ uri: displayUri }}
          style={styles.preview}
          resizeMode="contain"
        />

        {/* Detection badge */}
        {uploadResult.corners.detected && (
          <Animatable.View animation="fadeInDown" style={styles.detectedBadge}>
            <Icon name="vector-square" size={14} color={Colors.success} />
            <Text style={styles.detectedText}>Document detected</Text>
          </Animatable.View>
        )}
      </View>

      {/* Filter strip */}
      <View style={styles.filterSection}>
        <Text style={styles.filterSectionTitle}>FILTERS</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}>
          {FILTERS.map(f => (
            <FilterItem
              key={f.id}
              filter={f}
              active={activeFilter === f.id}
              onPress={() => handleFilterSelect(f.id)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Action row */}
      <View style={[styles.actionRow, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity style={styles.actionBtn}>
          <Icon name="crop" size={22} color={Colors.textSecondary} />
          <Text style={styles.actionBtnText}>Crop</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn}>
          <Icon name="rotate-left" size={22} color={Colors.textSecondary} />
          <Text style={styles.actionBtnText}>Rotate</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('OCR', { fileId: uploadResult.file_id })}>
          <Icon name="text-recognition" size={22} color={Colors.textSecondary} />
          <Text style={styles.actionBtnText}>OCR</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtnPrimary}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.actionBtnGradient}>
            <Icon name="plus" size={22} color="#fff" />
            <Text style={styles.actionBtnTextPrimary}>Add Page</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
  headerTitle: {
    ...Typography.h3,
    flex: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  nameInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
    paddingVertical: 10,
  },
  previewContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    position: 'relative',
  },
  preview: {
    flex: 1,
    width: '100%',
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: 12,
  },
  processingText: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '500',
  },
  detectedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.success,
    gap: 5,
  },
  detectedText: {
    color: Colors.success,
    fontSize: 11,
    fontWeight: '600',
  },
  filterSection: {
    paddingTop: 12,
  },
  filterSectionTitle: {
    ...Typography.label,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  filterList: {
    paddingHorizontal: 12,
    gap: 4,
  },
  filterItem: {
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: 'relative',
  },
  filterIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 4,
  },
  filterLabel: {
    ...Typography.caption,
    fontSize: 10,
  },
  filterDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    bottom: 0,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    gap: 4,
  },
  actionBtnText: {
    ...Typography.caption,
    fontSize: 11,
  },
  actionBtnPrimary: {
    flex: 1.5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  actionBtnTextPrimary: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
