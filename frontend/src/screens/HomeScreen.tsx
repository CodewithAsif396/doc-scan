import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  StatusBar, RefreshControl, Dimensions, Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';

import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { DocumentAPI, Document } from '../utils/api';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

interface Props {
  navigation: any;
}

const FilterChip = ({
  label, active, onPress,
}: { label: string; active: boolean; onPress: () => void }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.chip, active && styles.chipActive]}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </TouchableOpacity>
);

const DocumentCard = ({
  doc, onPress, onLongPress, index,
}: { doc: Document; onPress: () => void; onLongPress: () => void; index: number }) => {
  const pageCount = doc.pages.length;
  const date = format(new Date(doc.updated_at || doc.created_at), 'MMM d');

  return (
    <Animatable.View
      animation="fadeInUp"
      delay={index * 80}
      duration={400}
      useNativeDriver>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.card}>
        <LinearGradient
          colors={Colors.gradientCard}
          style={styles.cardGradient}>
          {/* Thumbnail area */}
          <View style={styles.cardThumb}>
            <View style={styles.cardThumbInner}>
              <Icon name="file-document-outline" size={36} color={Colors.primary} />
            </View>
            {pageCount > 1 && (
              <View style={styles.pageBadge}>
                <Text style={styles.pageBadgeText}>{pageCount}</Text>
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {doc.name}
            </Text>
            <View style={styles.cardMeta}>
              <Icon name="calendar-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.cardDate}> {date}</Text>
            </View>
            <View style={styles.cardMeta}>
              <Icon name="file-multiple-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.cardDate}> {pageCount} page{pageCount !== 1 ? 's' : ''}</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animatable.View>
  );
};

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filtered, setFiltered] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');

  const fetchDocuments = useCallback(async () => {
    try {
      const docs = await DocumentAPI.list();
      setDocuments(docs);
      setFiltered(docs);
    } catch {
      // Offline: show empty state
      setDocuments([]);
      setFiltered([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchDocuments);
    return unsubscribe;
  }, [navigation, fetchDocuments]);

  useEffect(() => {
    let result = [...documents];
    if (search) {
      result = result.filter(d =>
        d.name.toLowerCase().includes(search.toLowerCase()),
      );
    }
    if (sortBy === 'date') {
      result.sort((a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      );
    } else {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }
    setFiltered(result);
  }, [documents, search, sortBy]);

  const handleDelete = (doc: Document) => {
    Alert.alert('Delete Document', `Delete "${doc.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await DocumentAPI.delete(doc.id);
          fetchDocuments();
        },
      },
    ]);
  };

  const renderEmpty = () => (
    <Animatable.View animation="fadeIn" style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name="file-document-outline" size={64} color={Colors.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>No Documents Yet</Text>
      <Text style={styles.emptySubtitle}>
        Tap the scan button below to capture your first document
      </Text>
    </Animatable.View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerGreeting}>My Documents</Text>
          <Text style={styles.headerCount}>
            {documents.length} document{documents.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.headerAction}>
          <Icon name="magnify" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Sort chips */}
      <View style={styles.chipRow}>
        <FilterChip
          label="Recent"
          active={sortBy === 'date'}
          onPress={() => setSortBy('date')}
        />
        <FilterChip
          label="Name"
          active={sortBy === 'name'}
          onPress={() => setSortBy('name')}
        />
      </View>

      {/* Document Grid */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => (
          <DocumentCard
            doc={item}
            index={index}
            onPress={() => navigation.navigate('Document', { docId: item.id })}
            onLongPress={() => handleDelete(item)}
          />
        )}
        ListEmptyComponent={!loading ? renderEmpty() : null}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchDocuments(); }}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      {/* FAB */}
      <View style={[styles.fabContainer, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Camera')}
          activeOpacity={0.9}
          style={styles.fab}>
          <LinearGradient colors={Colors.gradientPrimary} style={styles.fabGradient}>
            <Icon name="camera-plus" size={28} color={Colors.textOnPrimary} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerGreeting: {
    ...Typography.h2,
    fontSize: 26,
  },
  headerCount: {
    ...Typography.bodySmall,
    marginTop: 2,
  },
  headerAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primaryGhost,
    borderColor: Colors.primary,
  },
  chipText: {
    ...Typography.bodySmall,
    fontSize: 13,
    fontWeight: '500',
  },
  chipTextActive: {
    color: Colors.primaryLight,
  },
  grid: {
    paddingHorizontal: 12,
    paddingBottom: 100,
  },
  row: {
    gap: 12,
    marginBottom: 12,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardGradient: {
    padding: 0,
  },
  cardThumb: {
    height: 120,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cardThumbInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primaryGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  pageBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  cardInfo: {
    padding: 12,
  },
  cardTitle: {
    ...Typography.body,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  cardDate: {
    ...Typography.caption,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    ...Typography.h3,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    ...Typography.bodySmall,
    textAlign: 'center',
    lineHeight: 20,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fab: {
    borderRadius: 36,
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
