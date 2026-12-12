import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AIDraftSheet, { SparkleIcon } from '../components/AIDraftSheet';

const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 40 : 44;
const BRAND = '#EE4323';

const BackIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path d="M15 5l-7 7 7 7" stroke="#000000" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SendIcon = ({ color }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M3 11.5L21 3l-8.5 18-2-7.5L3 11.5z" fill={color} />
  </Svg>
);

export default function TicketDetailScreen({ ticket: ticketProp, visible, onClose, ChannelIcon }) {
  // Keep showing the last ticket while the modal slides out
  const lastTicket = useRef(ticketProp);
  if (ticketProp) lastTicket.current = ticketProp;
  const ticket = lastTicket.current;
  const insets = useSafeAreaInsets();
  const [reply, setReply] = useState('');
  const [sent, setSent] = useState([]);
  const [draftOpen, setDraftOpen] = useState(false);

  const handleClose = () => {
    if (draftOpen) {
      setDraftOpen(false);
      return;
    }
    setReply('');
    setSent([]);
    onClose();
  };

  const handleSend = () => {
    if (!reply.trim()) return;
    setSent((prev) => [...prev, reply.trim()]);
    setReply('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      {ticket && (
        <View style={styles.container}>
          <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <BackIcon />
            </TouchableOpacity>
            <View style={styles.avatar}>
              <ChannelIcon channel={ticket.channel} size={20} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerName} numberOfLines={1}>{ticket.username}</Text>
              <Text style={styles.headerSub}>#{1000 + Number(ticket.id)} · {ticket.channel}</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>Open</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Conversation */}
            <ScrollView style={styles.flex} contentContainerStyle={styles.conversation}>
              <Text style={styles.dayLabel}>Today</Text>
              <View style={styles.bubbleIn}>
                <Text style={styles.bubbleInText}>{ticket.message}</Text>
                <Text style={styles.bubbleTime}>{ticket.time}</Text>
              </View>
              {sent.map((text, i) => (
                <View key={i} style={styles.bubbleOut}>
                  <Text style={styles.bubbleOutText}>{text}</Text>
                  <Text style={[styles.bubbleTime, styles.bubbleTimeOut]}>Just now</Text>
                </View>
              ))}
            </ScrollView>

            {/* Reply composer */}
            <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <TextInput
                style={styles.input}
                placeholder="Write a reply..."
                placeholderTextColor="rgba(46, 46, 46, 0.5)"
                value={reply}
                onChangeText={setReply}
                multiline
              />
              <View style={styles.composerActions}>
                <TouchableOpacity style={styles.aiButton} onPress={() => setDraftOpen(true)}>
                  <SparkleIcon size={16} />
                  <Text style={styles.aiButtonText}>AI Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sendButton, !reply.trim() && styles.sendDisabled]}
                  onPress={handleSend}
                  disabled={!reply.trim()}
                >
                  <SendIcon color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>

          <AIDraftSheet
            visible={draftOpen}
            ticket={ticket}
            onClose={() => setDraftOpen(false)}
            onUseDraft={(text) => setReply(text)}
          />
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: STATUS_BAR_HEIGHT + 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(46, 46, 46, 0.1)',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#292929',
  },
  headerSub: {
    fontSize: 12,
    color: 'rgba(93, 92, 93, 0.7)',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(238, 67, 35, 0.1)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: BRAND,
  },
  conversation: {
    padding: 16,
    gap: 12,
  },
  dayLabel: {
    alignSelf: 'center',
    fontSize: 12,
    color: 'rgba(93, 92, 93, 0.6)',
  },
  bubbleIn: {
    alignSelf: 'flex-start',
    maxWidth: '85%',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 12,
  },
  bubbleInText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#292929',
  },
  bubbleOut: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    backgroundColor: BRAND,
    borderRadius: 16,
    borderTopRightRadius: 4,
    padding: 12,
  },
  bubbleOutText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#FFFFFF',
  },
  bubbleTime: {
    fontSize: 11,
    color: 'rgba(93, 92, 93, 0.6)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  bubbleTimeOut: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  composer: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  input: {
    minHeight: 44,
    maxHeight: 140,
    fontSize: 15,
    color: '#000000',
    backgroundColor: 'rgba(234, 234, 234, 0.3)',
    borderWidth: 1,
    borderColor: '#EDEDED',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  composerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(238, 67, 35, 0.4)',
    backgroundColor: 'rgba(238, 67, 35, 0.06)',
  },
  aiButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: BRAND,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.4,
  },
});
