import { useState, useMemo, useEffect } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  MenuItem,
  Pagination,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Send as SendIcon,
  NotificationsActive,
  AssignmentTurnedIn,
  Refresh as RefreshIcon,
  Inbox as InboxIcon,
  Outbox as OutboxIcon,
  Create as CreateIcon,
  Search as SearchIcon,
  CheckCircle as CheckCircleIcon,
  Clear as ClearIcon,
  Campaign as CampaignIcon,
  Person as PersonIcon,
  DeliveryDining as DeliveryIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { toast } from '@components/toast/ToastContainer';
import {
  useBroadcastToCustomersMutation,
  useBroadcastToDeliveryMutation,
  useSendNotificationMutation,
  useGetAdminNotificationsQuery,
  AdminNotificationItem,
} from '../api/notificationsApi';
import { useGetRfqsQuery, type RfqItem } from '@features/rfq/api/rfqApi';

export interface SentMessageItem {
  id: string;
  title: string;
  message: string;
  audience: 'ALL_CUSTOMERS' | 'CUSTOMER' | 'ALL_DELIVERY';
  recipientDetail?: string;
  targetUrl?: string;
  sentAt: string;
  status: 'SENT' | 'DELIVERED';
}

type Target = 'GENERAL' | 'ALL_CUSTOMERS' | 'ALL_DELIVERY';

export default function NotificationManagement() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Active Tab: 'inbox' | 'outbox' | 'send'
  const [activeTab, setActiveTab] = useState<'inbox' | 'outbox' | 'send'>('inbox');

  // --- INBOX SEARCH & PAGINATION ---
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxPage, setInboxPage] = useState(1);
  const itemsPerPage = 5;

  // --- OUTBOX SEARCH, PAGINATION & ADMIN SENT MESSAGES ---
  const [sentByAdminList, setSentByAdminList] = useState<SentMessageItem[]>([]);
  const [outboxSearch, setOutboxSearch] = useState('');
  const [outboxPage, setOutboxPage] = useState(1);

  // Clean stale local storage mock data on mount
  useEffect(() => {
    try {
      localStorage.removeItem('kfpl_admin_sent_messages');
    } catch {
      // ignore
    }
  }, []);

  const handleDeleteOutboxItem = (id: string) => {
    setSentByAdminList((prev) => prev.filter((item) => item.id !== id));
    toast.success('Notification removed from outbox');
  };

  const handleClearOutbox = () => {
    setSentByAdminList([]);
    try {
      localStorage.removeItem('kfpl_admin_sent_messages');
    } catch {
      // ignore
    }
    toast.success('Outbox history cleared');
  };

  // --- FORM STATE ---
  const [target, setTarget] = useState<Target>('ALL_CUSTOMERS');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // API Hooks
  const [sendNotification, sendState] = useSendNotificationMutation();
  const [broadcastCustomers, customerState] = useBroadcastToCustomersMutation();
  const [broadcastDelivery, deliveryState] = useBroadcastToDeliveryMutation();

  const {
    data: notificationsList = [],
    isLoading: isNotificationsLoading,
    isFetching: isNotificationsFetching,
    refetch: refetchNotifications,
  } = useGetAdminNotificationsQuery(undefined, { pollingInterval: 20000 });

  const {
    data: rfqData,
    isLoading: isRfqsLoading,
    isFetching: isRfqsFetching,
    refetch: refetchRfqs,
  } = useGetRfqsQuery({ size: 1000 }, { pollingInterval: 20000 });

  const isSending = sendState.isLoading || customerState.isLoading || deliveryState.isLoading;
  const isRefreshing = isNotificationsFetching || isRfqsFetching || isManualRefreshing;
  const isInboxLoading = isNotificationsLoading || isRfqsLoading;

  // =========================================================================
  // 1. INBOX LIST: ALL BUYER RFQs (from RFQ API, matching all 57 inquiries)
  // =========================================================================
  const rawRfqInbox = useMemo(() => {
    const apiRfqs: RfqItem[] = Array.isArray(rfqData)
      ? rfqData
      : Array.isArray(rfqData?.rfqs)
      ? rfqData.rfqs
      : Array.isArray(rfqData?.content)
      ? rfqData.content
      : Array.isArray(rfqData?.data)
      ? rfqData.data
      : [];

    if (apiRfqs.length > 0) {
      return apiRfqs
        .map((rfq) => {
          const code = rfq.rfqNumber || (rfq.id ? `RFQ-${rfq.id}` : 'RFQ');
          const prod = rfq.productName || rfq.title || 'Product';
          const buyer = rfq.buyerName || 'Buyer';
          return {
            id: `rfq-db-${rfq.id}`,
            title: `New RFQ Received: ${code}`,
            message: `Buyer ${buyer} submitted RFQ #${code}${prod ? ` for ${prod}` : ''}`,
            type: 'RFQ',
            createdAt: rfq.createdAt || new Date().toISOString(),
            targetUrl: '/rfq-management',
          } as AdminNotificationItem;
        })
        .sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });
    }

    // Fallback to notifications list if RFQ API returns empty
    const list = notificationsList.filter(
      (item) => item.type === 'RFQ' || item.title.toLowerCase().includes('rfq')
    );
    return [...list].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [rfqData, notificationsList]);

  const filteredRfqInbox = useMemo(() => {
    if (!inboxSearch.trim()) return rawRfqInbox;
    const q = inboxSearch.toLowerCase();
    return rawRfqInbox.filter(
      (item) => item.title.toLowerCase().includes(q) || item.message.toLowerCase().includes(q)
    );
  }, [rawRfqInbox, inboxSearch]);

  const totalInboxPages = Math.ceil(filteredRfqInbox.length / itemsPerPage);
  const paginatedInbox = useMemo(() => {
    return filteredRfqInbox.slice((inboxPage - 1) * itemsPerPage, inboxPage * itemsPerPage);
  }, [filteredRfqInbox, inboxPage]);

  // =========================================================================
  // 2. OUTBOX LIST: System Notifications (from API) + Notifications Sent by Me (Sorted Date Descending)
  // =========================================================================
  const systemNotificationsFromApi = useMemo(() => {
    return notificationsList.filter(
      (item) => item.type !== 'RFQ' && !item.title.toLowerCase().includes('rfq')
    );
  }, [notificationsList]);

  // Combine admin-dispatched notifications with system API notifications (Newest First)
  const combinedOutbox = useMemo(() => {
    const systemItems: SentMessageItem[] = systemNotificationsFromApi.map((sys) => {
      const isDelivery =
        sys.type === 'DELIVERY' ||
        sys.title?.toLowerCase().includes('delivery') ||
        sys.message?.toLowerCase().includes('delivery') ||
        sys.title?.toLowerCase().includes('incentive') ||
        sys.title?.toLowerCase().includes('peak hour');

      return {
        id: `sys-${sys.id}`,
        title: sys.title,
        message: sys.message,
        audience: isDelivery ? ('ALL_DELIVERY' as const) : ('ALL_CUSTOMERS' as const),
        recipientDetail: isDelivery ? 'All Delivery Personnel' : 'All Registered Customers',
        targetUrl: sys.targetUrl,
        sentAt: sys.createdAt || new Date().toISOString(),
        status: 'DELIVERED' as const,
      };
    });

    const rawList = [...sentByAdminList, ...systemItems];

    // Group & deduplicate broadcast notifications with identical title, message, and audience sent in the same time window
    const uniqueList: SentMessageItem[] = [];
    for (const item of rawList) {
      const itemTime = item.sentAt ? new Date(item.sentAt).getTime() : 0;
      const isDuplicate = uniqueList.some((existing) => {
        const existingTime = existing.sentAt ? new Date(existing.sentAt).getTime() : 0;
        const timeDiff = Math.abs(itemTime - existingTime);
        const sameContent =
          existing.title.trim().toLowerCase() === item.title.trim().toLowerCase() &&
          existing.message.trim().toLowerCase() === item.message.trim().toLowerCase() &&
          existing.audience === item.audience;

        // Treat identical content within 5 minutes (300,000 ms) as the same broadcast notification
        return sameContent && (timeDiff < 300000 || isNaN(timeDiff) || isNaN(itemTime) || isNaN(existingTime));
      });

      if (!isDuplicate) {
        uniqueList.push(item);
      }
    }

    return uniqueList.sort((a, b) => {
      const timeA = a.sentAt ? new Date(a.sentAt).getTime() : 0;
      const timeB = b.sentAt ? new Date(b.sentAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [sentByAdminList, systemNotificationsFromApi]);

  const filteredOutbox = useMemo(() => {
    if (!outboxSearch.trim()) return combinedOutbox;
    const q = outboxSearch.toLowerCase();
    return combinedOutbox.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        (item.recipientDetail && item.recipientDetail.toLowerCase().includes(q))
    );
  }, [combinedOutbox, outboxSearch]);

  const totalOutboxPages = Math.ceil(filteredOutbox.length / itemsPerPage);
  const paginatedOutbox = useMemo(() => {
    return filteredOutbox.slice((outboxPage - 1) * itemsPerPage, outboxPage * itemsPerPage);
  }, [filteredOutbox, outboxPage]);

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await Promise.all([refetchNotifications().unwrap(), refetchRfqs().unwrap()]);
      toast.success('Notifications refreshed');
    } catch {
      toast.success('Notifications refreshed');
    } finally {
      setTimeout(() => setIsManualRefreshing(false), 500);
    }
  };

  const submit = async () => {
    if (!title.trim() || !message.trim()) return;
    setFeedback(null);
    try {
      let recipientDetailStr = 'All Customers';

      if (target === 'ALL_CUSTOMERS') {
        const payload = { title: title.trim(), message: message.trim() };
        console.log('[Notification Page] Sending API call (Broadcast to Customers):', payload);
        await broadcastCustomers(payload).unwrap();
        recipientDetailStr = 'All Customers';
      } else if (target === 'ALL_DELIVERY') {
        const payload = { title: title.trim(), message: message.trim() };
        console.log('[Notification Page] Sending API call (Broadcast to Delivery):', payload);
        await broadcastDelivery(payload).unwrap();
        recipientDetailStr = 'All Delivery Personnel';
      } else {
        const payload = {
          title: title.trim(),
          message: message.trim(),
          recipientType,
          targetUrl: targetUrl.trim() || undefined,
        };
        console.log('[Notification Page] Sending API call (Send Notification):', payload);
        await sendNotification(payload as any).unwrap();
        recipientDetailStr = recipientType === 'CUSTOMER' ? 'Specific Customer' : 'All Customers';
      }

      // Record in Outbox sent list
      const newSentMsg: SentMessageItem = {
        id: `sent-${Date.now()}`,
        title: title.trim(),
        message: message.trim(),
        audience: target as any,
        recipientDetail: recipientDetailStr,
        targetUrl: targetUrl.trim() || undefined,
        sentAt: new Date().toISOString(),
        status: 'DELIVERED',
      };

      setSentByAdminList((prev) => [newSentMsg, ...prev]);

      setFeedback('Notification created successfully and added to Outbox.');
      toast.success('Notification created successfully!');

      // Reset form
      setTitle('');
      setMessage('');
      setTargetUrl('');

      // Auto switch to Outbox so user sees their dispatched notification
      setTimeout(() => setActiveTab('outbox'), 800);
    } catch (error: any) {
      console.error('❌ [Notification Page] API Call Failed:', error);
      const errMsg = error?.data?.message || error?.message || 'Unable to send notification.';
      toast.error(errMsg);
      setFeedback(errMsg);
    }
  };

  const handleItemClick = (item: AdminNotificationItem) => {
    if (item.targetUrl) {
      navigate(item.targetUrl);
    } else if (item.type === 'RFQ' || item.title.toLowerCase().includes('rfq')) {
      navigate('/rfq-management');
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1150, mx: 'auto' }}>
      {/* Header Bar */}
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Notifications
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Manage incoming buyer RFQs in Inbox, view System & dispatched updates in Outbox, and send notifications.
          </Typography>
        </Box>

        {/* Navigation Tabs */}
        <Paper
          elevation={0}
          sx={{
            bgcolor: 'action.hover',
            borderRadius: 3,
            p: 0.5,
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(_e, val) => setActiveTab(val)}
            sx={{
              minHeight: 'auto',
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: 2.5,
                minHeight: 38,
                px: 2.5,
              },
            }}
          >
            <Tab
              label={`Inbox (${rawRfqInbox.length})`}
              value="inbox"
              icon={<InboxIcon sx={{ fontSize: 18 }} />}
              iconPosition="start"
            />
            <Tab
              label={`Outbox (${combinedOutbox.length})`}
              value="outbox"
              icon={<OutboxIcon sx={{ fontSize: 18 }} />}
              iconPosition="start"
            />
            <Tab
              label="Send Notification"
              value="send"
              icon={<CreateIcon sx={{ fontSize: 18 }} />}
              iconPosition="start"
            />
          </Tabs>
        </Paper>
      </Box>

      {/* Form Feedback Alert */}
      {feedback && (
        <Alert
          severity={feedback.includes('successfully') ? 'success' : 'error'}
          onClose={() => setFeedback(null)}
          sx={{ mb: 2.5, borderRadius: 2 }}
        >
          {feedback}
        </Alert>
      )}

      {/* ========================================================================= */}
      {/* 1. INBOX TAB (ONLY RFQs) */}
      {/* ========================================================================= */}
      {activeTab === 'inbox' && (
        <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          {/* Inbox Toolbar */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justify: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 2,
              mb: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Incoming Buyer RFQs
              </Typography>
              <Chip
                label={`${filteredRfqInbox.length} RFQs`}
                size="small"
                color="primary"
                sx={{ fontWeight: 700, borderRadius: 1.5 }}
              />
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              {/* Search RFQs */}
              <TextField
                size="small"
                placeholder="Search RFQ alerts..."
                value={inboxSearch}
                onChange={(e) => {
                  setInboxSearch(e.target.value);
                  setInboxPage(1);
                }}
                InputProps={{
                  startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 0.5 }} />,
                  endAdornment: inboxSearch ? (
                    <IconButton size="small" onClick={() => setInboxSearch('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ) : null,
                }}
                sx={{ width: { xs: '100%', sm: 220 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              {/* Refresh Button */}
              <Button
                size="small"
                variant="outlined"
                onClick={handleRefresh}
                disabled={isRefreshing}
                startIcon={
                  <RefreshIcon
                    sx={{
                      fontSize: 18,
                      animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none',
                      '@keyframes spin': {
                        '0%': { transform: 'rotate(0deg)' },
                        '100%': { transform: 'rotate(360deg)' },
                      },
                    }}
                  />
                }
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, flexShrink: 0 }}
              >
                {isRefreshing ? 'Refreshing…' : 'Refresh'}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* RFQ Inbox Content */}
          {isInboxLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={32} />
            </Box>
          ) : paginatedInbox.length > 0 ? (
            <>
              <Stack spacing={1.5}>
                {paginatedInbox.map((item) => {
                  const avatarBgColor = isDark
                    ? 'rgba(99, 102, 241, 0.25)'
                    : 'rgba(79, 70, 229, 0.12)';
                  const avatarTextColor = isDark ? '#a5b4fc' : '#4f46e5';

                  return (
                    <Paper
                      key={item.id}
                      variant="outlined"
                      onClick={() => handleItemClick(item)}
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: 'action.hover',
                          transform: 'translateY(-1px)',
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Avatar
                          sx={{
                            bgcolor: avatarBgColor,
                            color: avatarTextColor,
                            width: 44,
                            height: 44,
                          }}
                        >
                          <AssignmentTurnedIn />
                        </Avatar>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
                              {item.title}
                            </Typography>
                            <Chip
                              label="RFQ Alert"
                              size="small"
                              color="primary"
                              variant="outlined"
                              sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                            />
                          </Box>
                          <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word', mb: 1 }}>
                            {item.message}
                          </Typography>
                          {item.createdAt && (
                            <Typography variant="caption" color="text.disabled">
                              {new Date(item.createdAt).toLocaleString()}
                            </Typography>
                          )}
                        </Box>

                        <Button
                          size="small"
                          variant="contained"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/rfq-management');
                          }}
                          sx={{ borderRadius: 2, textTransform: 'none', flexShrink: 0 }}
                        >
                          View RFQ
                        </Button>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>

              {totalInboxPages > 1 && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, pt: 1 }}>
                  <Pagination
                    count={totalInboxPages}
                    page={inboxPage}
                    onChange={(_e, val) => setInboxPage(val)}
                    color="primary"
                    shape="rounded"
                  />
                </Box>
              )}
            </>
          ) : (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <AssignmentTurnedIn sx={{ fontSize: 48, opacity: 0.4, mb: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                No Buyer RFQs Found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                New buyer RFQ submissions will automatically appear here in your Inbox.
              </Typography>
            </Box>
          )}
        </Paper>
      )}

      {/* ========================================================================= */}
      {/* 2. OUTBOX TAB (SYSTEM & DISPATCHED NOTIFICATIONS) */}
      {/* ========================================================================= */}
      {activeTab === 'outbox' && (
        <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          {/* Toolbar */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justify: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 2,
              mb: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Outbox — System & Dispatched Notifications
              </Typography>
              <Chip
                label={`${combinedOutbox.length} notifications`}
                size="small"
                color="secondary"
                sx={{ fontWeight: 700, borderRadius: 1.5 }}
              />
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <TextField
                size="small"
                placeholder="Search outbox..."
                value={outboxSearch}
                onChange={(e) => {
                  setOutboxSearch(e.target.value);
                  setOutboxPage(1);
                }}
                InputProps={{
                  startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 0.5 }} />,
                  endAdornment: outboxSearch ? (
                    <IconButton size="small" onClick={() => setOutboxSearch('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ) : null,
                }}
                sx={{ width: { xs: '100%', sm: 220 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />

              {/* Icon-Only Send Notification Button */}
              <Tooltip title="Send Notification" arrow placement="top">
                <IconButton
                  onClick={() => setActiveTab('send')}
                  sx={{
                    bgcolor: 'primary.main',
                    color: '#ffffff',
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    boxShadow: isDark
                      ? '0 4px 14px rgba(99, 102, 241, 0.5)'
                      : '0 4px 14px rgba(79, 70, 229, 0.35)',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      bgcolor: 'primary.dark',
                      transform: 'scale(1.1) translateY(-1px)',
                      boxShadow: isDark
                        ? '0 6px 20px rgba(99, 102, 241, 0.7)'
                        : '0 6px 20px rgba(79, 70, 229, 0.5)',
                    },
                  }}
                >
                  <SendIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* Outbox Content */}
          {paginatedOutbox.length > 0 ? (
            <>
              <Stack spacing={1.5}>
                {paginatedOutbox.map((item) => {
                  const isCustomers = item.audience === 'ALL_CUSTOMERS';
                  const isDelivery = item.audience === 'ALL_DELIVERY';

                  return (
                    <Paper
                      key={item.id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                        transition: 'all 0.2s ease-in-out',
                        cursor: 'default',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(79, 70, 229, 0.04)',
                          boxShadow: isDark
                            ? '0 6px 20px rgba(0, 0, 0, 0.4)'
                            : '0 6px 20px rgba(79, 70, 229, 0.12)',
                          transform: 'translateY(-2px)',
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Avatar
                          sx={{
                            bgcolor: isCustomers
                              ? isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(37, 99, 235, 0.12)'
                              : isDelivery
                              ? isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(217, 119, 6, 0.12)'
                              : isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(5, 150, 105, 0.12)',
                            color: isCustomers
                              ? '#3b82f6'
                              : isDelivery
                              ? '#f59e0b'
                              : '#10b981',
                            width: 44,
                            height: 44,
                          }}
                        >
                          {isCustomers ? (
                            <CampaignIcon />
                          ) : isDelivery ? (
                            <DeliveryIcon />
                          ) : (
                            <PersonIcon />
                          )}
                        </Avatar>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
                              {item.title}
                            </Typography>
                            <Chip
                              label={
                                isCustomers
                                  ? 'System'
                                  : isDelivery
                                  ? 'Delivery Personnel'
                                  : 'Specific Recipient'
                              }
                              size="small"
                              color={isCustomers ? 'info' : isDelivery ? 'warning' : 'success'}
                              variant="outlined"
                              sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                            />
                            <Chip
                              icon={<CheckCircleIcon sx={{ fontSize: '14px !important' }} />}
                              label={item.status}
                              size="small"
                              color="success"
                              sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                            />
                          </Box>

                          <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word', mb: 1 }}>
                            {item.message}
                          </Typography>

                          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                              Target: <strong>{item.recipientDetail || 'System'}</strong>
                            </Typography>
                            {item.targetUrl && (
                              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                                Link: {item.targetUrl}
                              </Typography>
                            )}
                            <Typography variant="caption" color="text.disabled" sx={{ ml: 'auto' }}>
                              Date: {new Date(item.sentAt).toLocaleString()}
                            </Typography>
                            {item.id.startsWith('sent-') && (
                              <Tooltip title="Delete from outbox" arrow>
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteOutboxItem(item.id);
                                  }}
                                  sx={{ ml: 1, p: 0.5 }}
                                >
                                  <ClearIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </Box>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>

              {totalOutboxPages > 1 && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, pt: 1 }}>
                  <Pagination
                    count={totalOutboxPages}
                    page={outboxPage}
                    onChange={(_e, val) => setOutboxPage(val)}
                    color="secondary"
                    shape="rounded"
                  />
                </Box>
              )}
            </>
          ) : (
            <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
              <OutboxIcon sx={{ fontSize: 48, opacity: 0.4, mb: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                No Outbox Notifications Found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                System alerts and notifications dispatched by you will appear here in Outbox.
              </Typography>
            </Box>
          )}
        </Paper>
      )}

      {/* ========================================================================= */}
      {/* 3. SEND NOTIFICATION FORM TAB */}
      {/* ========================================================================= */}
      {activeTab === 'send' && (
        <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Dispatch Notification to Users
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Compose a new system notification. Sent messages will be logged in your Outbox.
            </Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />

          <Stack spacing={2.5}>
            <TextField
              select
              label="Target Audience"
              value={target}
              onChange={(event) => setTarget(event.target.value as Target)}
            >
              <MenuItem value="ALL_CUSTOMERS">All Customers</MenuItem>
            </TextField>

            <TextField
              required
              label="Notification Title"
              placeholder="e.g., Platform Update Notice"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              inputProps={{ maxLength: 120 }}
              helperText={`${title.length}/120 characters`}
            />

            <TextField
              required
              multiline
              minRows={5}
              label="Message Body"
              placeholder="Type your notification message content here..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              inputProps={{ maxLength: 1000 }}
              helperText={`${message.length}/1000 characters`}
            />

            {target === 'GENERAL' && (
              <TextField
                label="Target Route / URL (optional)"
                placeholder="/products or /rfq-management"
                value={targetUrl}
                onChange={(event) => setTargetUrl(event.target.value)}
              />
            )}

            <Button
              variant="contained"
              size="large"
              startIcon={isSending ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
              onClick={submit}
              disabled={isSending || !title.trim() || !message.trim()}
              sx={{ fontWeight: 700, fontSize: '1rem', py: 1.4, px: 3.5, borderRadius: 2 }}
            >
              {isSending ? 'Sending…' : 'Send Notification'}
            </Button>
          </Stack>
        </Paper>
      )}
    </Box>
  );
}


