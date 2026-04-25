import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, ActivityIndicator, Clipboard, Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';

import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { OCRAPI, OCRResult } from '../utils/api';

interface Props {
  navigation: any;
  route: { params: { fileId: string } };
}

export const OCRScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { fileId } = route.params;

  const [result, setResult] = useState<OCRResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await OCRAPI.extract(fileId);
        setResult(data);
      } catch {
        setResult({ text: '', confidence: 0, word_count: 0, error: 'OCR failed. Make sure Tesseract is installed.' });
      } finally {
        setLoading(false);
      }
    })();
  }, [fileId]);

  const handleCopy = () => {
    if (result?.text) {
      Clipboard.setString(result.text);
      Alert.alert('Copied', 'Text copied to clipboard');
    }
  };

  const confidenceColor = result
    ? result.confidence > 80 ? Colors.success
    : result.confidence > 50 ? Colors.warning
    : Colors.error
    : Colors.textMuted;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Text Recognition</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={handleCopy} disabled={!result?.text}>
          <Icon name="content-copy" size={20} color={result?.text ? Colors.primary : Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Animatable.View animation="pulse" iterationCount="infinite">
            <View style={styles.loadingIcon}>
              <Icon name="text-recognition" size={40} color={Colors.accent} />
            </View>
          </Animatable.View>
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 16 }} />
          <Text style={styles.loadingText}>Extracting text from document...</Text>
          <Text style={styles.loadingSubtext}>This may take a moment</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <View style={[styles.statDot, { backgroundColor: confidenceColor }]} />
              <Text style={styles.statValue}>{result?.confidence?.toFixed(0)}%</Text>
              <Text style={styles.statLabel}>Confidence</Text>
            </View>
            <View style={styles.statCard}>
              <Icon name="text" size={18} color={Colors.accent} />
              <Text style={styles.statValue}>{result?.word_count}</Text>
              <Text style={styles.statLabel}>Words</Text>
            </View>
            <View style={styles.statCard}>
              <Icon name="format-letter-case" size={18} color={Colors.primary} />
              <Text style={styles.statValue}>{result?.text?.length ?? 0}</Text>
              <Text style={styles.statLabel}>Characters</Text>
            </View>
          </View>

          {/* Error message */}
          {result?.error && (
            <Animatable.View animation="fadeIn" style={styles.errorBanner}>
              <Icon name="alert-circle-outline" size={18} color={Colors.warning} />
              <Text style={styles.errorText}>{result.error}</Text>
            </Animatable.View>
          )}

          {/* Extracted text */}
          <View style={styles.textCard}>
            <View style={styles.textCardHeader}>
              <Icon name="format-quote-open" size={18} color={Colors.textMuted} />
              <Text style={styles.textCardTitle}>Extracted Text</Text>
            </View>
            {result?.text ? (
              <Text style={styles.extractedText} selectable>
                {result.text}
              </Text>
            ) : (
              <View style={styles.noText}>
                <Icon name="text-box-remove-outline" size={40} color={Colors.textMuted} />
                <Text style={styles.noTextLabel}>No text found</Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {!loading && result?.text && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
            <LinearGradient colors={Colors.gradientPrimary} style={styles.copyGradient}>
              <Icon name="content-copy" size={20} color="#fff" />
              <Text style={styles.copyText}>Copy All Text</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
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
  headerTitle: { ...Typography.h3, flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(6,182,212,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: { ...Typography.body, marginTop: 8 },
  loadingSubtext: { ...Typography.bodySmall },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statValue: {
    ...Typography.h3,
    fontSize: 22,
  },
  statLabel: {
    ...Typography.caption,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
  },
  errorText: {
    ...Typography.bodySmall,
    color: Colors.warning,
    flex: 1,
  },
  textCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  textCardTitle: { ...Typography.label },
  extractedText: {
    ...Typography.body,
    lineHeight: 24,
    color: Colors.textPrimary,
  },
  noText: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 10,
  },
  noTextLabel: { ...Typography.bodySmall },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  copyBtn: { borderRadius: 14, overflow: 'hidden' },
  copyGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  copyText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
