import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Badge, Typography } from '@mui/material';
import { Breadcrumb } from '@components/Breadcrumb';
import AppLoader from '@components/AppLoader';
import ThemeSwitcher from '@components/ThemeSwitcher';
import { Bell, FileText, MessageSquare, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@components/toast/ToastContainer';
import {
  useGetAdminNotificationsQuery,
  useGetUnreadCountQuery,
  AdminNotificationItem,
} from '../../../features/notifications/api/notificationsApi';
import { useGetRfqsQuery, type RfqItem } from '../../../features/rfq/api/rfqApi';
import { playRfqNotificationSound } from '../../../utils/soundNotification';

const TopNav: React.FC = () => {
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const { data: unreadData } = useGetUnreadCountQuery(undefined, { pollingInterval: 10000 });
  const { data: notificationsList = [], isLoading: isNotificationsLoading } = useGetAdminNotificationsQuery(
    undefined,
    { pollingInterval: 10000 },
  );
  const { data: rfqData } = useGetRfqsQuery({ size: 50 }, { pollingInterval: 10000 });

  const knownRfqIdsRef = useRef<Set<string | number>>(new Set());
  const isInitialLoadRef = useRef(true);

  // Real-time detector for incoming customer RFQs
  useEffect(() => {
    const rawList: RfqItem[] = Array.isArray(rfqData)
      ? rfqData
      : Array.isArray(rfqData?.rfqs)
      ? rfqData.rfqs
      : Array.isArray(rfqData?.content)
      ? rfqData.content
      : Array.isArray(rfqData?.data)
      ? rfqData.data
      : [];

    if (!rawList.length) return;

    if (isInitialLoadRef.current) {
      rawList.forEach((rfq) => knownRfqIdsRef.current.add(rfq.id));
      isInitialLoadRef.current = false;
      return;
    }

    const newRfqs = rawList.filter((rfq) => !knownRfqIdsRef.current.has(rfq.id));
    if (newRfqs.length > 0) {
      newRfqs.forEach((rfq) => {
        knownRfqIdsRef.current.add(rfq.id);
        const buyer = rfq.buyerName || 'Customer';
        const code = rfq.rfqNumber || (rfq.id ? `RFQ-${rfq.id}` : 'RFQ');
        const prod = rfq.productName ? ` for ${rfq.productName}` : '';

        toast.custom({
          message: `New Buyer RFQ Received: ${code} from ${buyer}${prod}`,
          type: 'success',
          duration: 7000,
          action: {
            label: 'View RFQ',
            onClick: () => navigate('/rfq-management'),
          },
        });
      });

      // Play RFQ Notification Bell sound (MP3 + Web Audio synth fallback)
      playRfqNotificationSound();
    }
  }, [rfqData, navigate]);

  const apiRfqsCount = useMemo(() => {
    if (Array.isArray(rfqData)) return rfqData.length;
    if (Array.isArray(rfqData?.rfqs)) return rfqData.rfqs.length;
    if (Array.isArray(rfqData?.content)) return rfqData.content.length;
    if (Array.isArray(rfqData?.data)) return rfqData.data.length;
    return 0;
  }, [rfqData]);

  const deduplicatedNotifications = useMemo(() => {
    const list: AdminNotificationItem[] = [];
    for (const item of notificationsList) {
      const itemTime = item.createdAt ? new Date(item.createdAt).getTime() : 0;
      const isDuplicate = list.some((existing) => {
        const existingTime = existing.createdAt ? new Date(existing.createdAt).getTime() : 0;
        const timeDiff = Math.abs(itemTime - existingTime);
        const sameContent =
          existing.title?.trim().toLowerCase() === item.title?.trim().toLowerCase() &&
          existing.message?.trim().toLowerCase() === item.message?.trim().toLowerCase();
        return sameContent && (timeDiff < 300000 || isNaN(timeDiff) || isNaN(itemTime) || isNaN(existingTime));
      });
      if (!isDuplicate) {
        list.push(item);
      }
    }
    return list;
  }, [notificationsList]);

  const unreadCount =
    unreadData?.unreadCount ??
    unreadData?.count ??
    (deduplicatedNotifications.filter((n) => !n.read && !n.isRead).length || apiRfqsCount);

  const handleNotificationClick = (item: AdminNotificationItem) => {
    setNotificationsOpen(false);
    if (item.targetUrl) {
      navigate(item.targetUrl);
    } else if (item.type === 'RFQ' || item.title.toLowerCase().includes('rfq')) {
      navigate('/rfq-management');
    } else {
      navigate('/notifications');
    }
  };

  return (
    <>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 24px', background: 'var(--color-header)', borderBottom: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)', backdropFilter: 'blur(20px)', position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ minWidth: 180, display: 'grid', gap: 4 }}>
          <Breadcrumb />
          <Typography component="div" sx={{ fontSize: 12, color: 'text.secondary', display: { xs: 'none', md: 'block' } }}>
            Manage operations, catalogs, and admin workflows.
          </Typography>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div className="header-notification-wrap">
            <button
              type="button"
              aria-label="Open notifications"
              aria-expanded={notificationsOpen}
              onClick={() => {
                playRfqNotificationSound();
                setNotificationsOpen((open) => !open);
              }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                border: '1px solid var(--color-border)',
                background: 'var(--color-card)',
                color: 'var(--color-text-muted)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                cursor: 'pointer',
              }}
            >
              <Badge badgeContent={unreadCount} color="error" max={99}>
                <Bell size={16} />
              </Badge>
            </button>
            {notificationsOpen && (
              <>
                <button className="notification-dismiss-layer" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)} />
                <div className="notification-popover">
                  <div className="notification-popover-header">
                    <div>
                      <strong>Notifications</strong>
                      <span>Notification center</span>
                    </div>
                    <button onClick={() => { setNotificationsOpen(false); navigate('/notifications'); }}>View all</button>
                  </div>
                  <div className="notification-list" style={{ maxHeight: 380, overflowY: 'auto', padding: 8 }}>
                    {isNotificationsLoading ? (
                      <div className="notification-empty" style={{ padding: 20, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">Loading notifications…</Typography>
                      </div>
                    ) : deduplicatedNotifications.length > 0 ? (
                      deduplicatedNotifications.slice(0, 10).map((item) => {
                        const isRfq = item.type === 'RFQ' || item.title.toLowerCase().includes('rfq');
                        const isEnquiry = item.type === 'CUSTOMER_ENQUIRY' || item.title.toLowerCase().includes('enquiry');
                        return (
                          <div
                            key={item.id}
                            onClick={() => handleNotificationClick(item)}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 10,
                              marginBottom: 6,
                              cursor: 'pointer',
                              background: item.isRead || item.read ? 'transparent' : 'var(--color-bg-hover, rgba(79, 70, 229, 0.08))',
                              border: '1px solid var(--color-border, #e2e8f0)',
                              display: 'flex',
                              gap: 12,
                              alignItems: 'flex-start',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <div style={{ marginTop: 2, color: isRfq ? '#4f46e5' : isEnquiry ? '#059669' : '#3b82f6' }}>
                              {isRfq ? <FileText size={18} /> : isEnquiry ? <MessageSquare size={18} /> : <Info size={18} />}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text)', marginBottom: 2 }}>
                                {item.title}
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {item.message}
                              </div>
                              {item.createdAt && (
                                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>
                                  {new Date(item.createdAt).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="notification-empty">
                        <Bell size={22} />
                        <strong>No new notifications</strong>
                        <span>You are all caught up! Incoming RFQs and customer enquiries will appear here.</span>
                        <button onClick={() => { setNotificationsOpen(false); navigate('/notifications'); }}>
                          Open notification center
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
          <ThemeSwitcher />
        </div>
      </header>
      <AppLoader />
    </>
  );
};

export default TopNav;
