import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileWishlist } from '../../context/MobileWishlistContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const COMPARE_ROWS = [
  { key: 'category', label: 'Category' },
  {
    key: 'location',
    label: 'Location',
    getValue: (c) => [c.city || c.district, c.state].filter(Boolean).join(', ') || '—',
  },
  { key: 'affiliation', label: 'Affiliation' },
  { key: 'address', label: 'Address' },
  { key: 'pincode', label: 'Pincode' },
  { key: 'website', label: 'Website' },
];

export default function WishlistScreen({ navigation }) {
  const {
    wishlist,
    removeWishlistItem,
    refreshWishlist,
    compareCollegeIds,
    canCompareItem,
    isSelectedForCompare,
    toggleCompareCollege,
    clearCompareColleges,
  } = useMobileWishlist();

  const insets = useSafeAreaInsets();
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const selectedColleges = useMemo(
    () =>
      wishlist.filter(
        (item) => canCompareItem(item) && compareCollegeIds.includes(item.collegeId)
      ),
    [wishlist, canCompareItem, compareCollegeIds]
  );

  const canOpenCompare = selectedColleges.length >= 2;
  const maxReached = compareCollegeIds.length >= 3;

  useFocusEffect(
    useCallback(() => {
      refreshWishlist?.();
    }, [refreshWishlist])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Saved Colleges ({wishlist.length})</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          selectedColleges.length > 0 && { paddingBottom: 92 },
        ]}
      >
        {wishlist.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="heart-outline" size={42} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Saved Colleges Yet</Text>
            <Text style={styles.emptySub}>
              Tap the heart icon on any college card to shortlist and compare it here.
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.hintText}>
              Select 2 to 3 saved colleges to compare side by side.
            </Text>

            {wishlist.map((item) => {
              const comparable = canCompareItem(item);
              const selected = isSelectedForCompare(item.collegeId);
              const disableAdd = comparable && !selected && maxReached;

              return (
                <View
                  key={item.collegeId}
                  style={[styles.card, selected && styles.cardSelected]}
                >
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.collegeName}>{item.collegeName}</Text>
                      <Text style={styles.metaText}>
                        {[item.city || item.district, item.state]
                          .filter(Boolean)
                          .join(', ')}
                        {item.savedAt ? ` • Saved on ${item.savedAt}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => removeWishlistItem(item.collegeId)}
                      style={styles.trashBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={styles.outlineBtn}
                      onPress={() =>
                        navigation.navigate('CollegeDetail', { college: item })
                      }
                    >
                      <Text style={styles.outlineText}>View Details</Text>
                    </TouchableOpacity>

                    {comparable ? (
                      <TouchableOpacity
                        style={[
                          styles.compareToggleBtn,
                          selected && styles.compareToggleBtnActive,
                          disableAdd && styles.compareToggleBtnDisabled,
                        ]}
                        disabled={disableAdd}
                        onPress={() => toggleCompareCollege(item.collegeId)}
                      >
                        <Ionicons
                          name={selected ? 'checkbox' : 'square-outline'}
                          size={15}
                          color={selected ? '#FFFFFF' : '#1D4ED8'}
                        />
                        <Text
                          style={[
                            styles.compareToggleText,
                            selected && styles.compareToggleTextActive,
                          ]}
                        >
                          {selected ? 'Selected' : 'Compare'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() =>
                        navigation.navigate('MainTabs', {
                          screen: 'Courses',
                          params: {
                            collegeId: item.collegeId,
                            collegeName: item.collegeName,
                          },
                        })
                      }
                    >
                      <Text style={styles.primaryText}>Courses →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {selectedColleges.length > 0 ? (
        <View
          style={[
            styles.compareBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View>
            <Text style={styles.compareBarTitle}>
              {selectedColleges.length}/3 Colleges Selected
            </Text>
            <TouchableOpacity onPress={clearCompareColleges}>
              <Text style={styles.clearLink}>Clear selection</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.compareActionBtn,
              !canOpenCompare && styles.compareActionBtnDisabled,
            ]}
            disabled={!canOpenCompare}
            onPress={() => setCompareModalOpen(true)}
          >
            <Text style={styles.compareActionText}>
              Compare ({selectedColleges.length})
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal
        visible={compareModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCompareModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 18) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Compare Colleges</Text>
              <TouchableOpacity onPress={() => setCompareModalOpen(false)}>
                <Ionicons name="close" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View>
                <View style={styles.tableRow}>
                  <View style={styles.labelCell}>
                    <Text style={styles.headerCellText}>Feature</Text>
                  </View>
                  {selectedColleges.map((c) => (
                    <View key={c.collegeId} style={styles.valueCell}>
                      <Text style={styles.headerCellText} numberOfLines={2}>
                        {c.collegeName}
                      </Text>
                    </View>
                  ))}
                </View>

                {COMPARE_ROWS.map((row) => (
                  <View key={row.key} style={styles.tableRow}>
                    <View style={styles.labelCell}>
                      <Text style={styles.rowLabel}>{row.label}</Text>
                    </View>
                    {selectedColleges.map((c) => (
                      <View key={`${row.key}-${c.collegeId}`} style={styles.valueCell}>
                        <Text style={styles.rowValue}>
                          {row.getValue ? row.getValue(c) : c[row.key] || '—'}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  scroll: { padding: 14 },
  hintText: { fontSize: 12, color: '#64748B', marginBottom: 10 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 10 },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardSelected: {
    borderColor: '#1D4ED8',
    backgroundColor: '#F8FAFF',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  collegeName: { fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  metaText: { fontSize: 12, color: '#64748B', marginTop: 3 },
  trashBtn: { padding: 4 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  compareToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
  },
  compareToggleBtnActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1D4ED8',
  },
  compareToggleBtnDisabled: {
    opacity: 0.45,
  },
  compareToggleText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  compareToggleTextActive: { color: '#FFFFFF' },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#1D4ED8',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  compareBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  compareBarTitle: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  clearLink: { fontSize: 12, fontWeight: '600', color: '#EF4444', marginTop: 2 },
  compareActionBtn: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  compareActionBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  compareActionText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  labelCell: {
    width: 100,
    paddingVertical: 10,
    paddingRight: 10,
    backgroundColor: '#F8FAFC',
  },
  valueCell: {
    width: 160,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  headerCellText: { fontSize: 12.5, fontWeight: '800', color: '#0F172A' },
  rowLabel: { fontSize: 12, fontWeight: '700', color: '#475569' },
  rowValue: { fontSize: 12, color: '#0F172A' },
});