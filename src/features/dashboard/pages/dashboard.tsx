import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Cancel,
  CheckCircle,
  Inventory2,
  LocalOffer,
  PendingActions,
  People,
  RequestQuote,
  ShoppingBag,
  Receipt,
  WarningAmber,
} from '@mui/icons-material';
import {
  Box,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import dayjs from 'dayjs';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { useGetDashboardSummaryQuery } from '../api/dashboardApi';
import { useGetRfqsQuery } from '../../rfq/api/rfqApi';
import { useGetProductsQuery } from '../../products/api/productApi';
import { useGetCustomersQuery } from '../../customers/api/customerApi';

const fields = [
  { label: 'Total Products', helper: 'Catalogue items', color: '#6366f1', icon: ShoppingBag },
  { label: 'Total Quotations', helper: 'Approved responses', color: '#10b981', icon: Receipt },
  { label: 'Total Buyers', helper: 'Registered accounts', color: '#3b82f6', icon: People },
  { label: 'Total RFQs', helper: 'Buyer requests', color: '#f59e0b', icon: RequestQuote },
];

const panelSx = {
  border: '1px solid var(--color-border)',
  borderRadius: 4,
  background: 'var(--color-card-elevated)',
  boxShadow: '0 14px 36px rgba(15, 23, 42, 0.06)',
};

const getRfqStatus = (rfq: any, hasLocalQuote: boolean) => {
  const status = String(rfq.status || '').toUpperCase();
  const quotationStatus = String(rfq.quotation?.status || '').toUpperCase();
  if (rfq.isAccepted || rfq.quotation?.isAccepted || status === 'ACCEPTED' || quotationStatus === 'ACCEPTED') return 'Accepted';
  if (rfq.isRejected || rfq.quotation?.isRejected || status === 'REJECTED' || quotationStatus === 'REJECTED') return 'Rejected';
  if (hasLocalQuote || rfq.quotation || status === 'QUOTED' || status === 'RESPONDED') return 'Quoted';
  return 'Pending';
};

export default function AdminDashboard() {
  const { isDark } = useAppTheme();

  // Queries
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummaryQuery();
  const { data: rfqData, isLoading: isRfqsLoading } = useGetRfqsQuery({ page: 0, size: 100 });
  const { data: productsData, isLoading: isProductsLoading } = useGetProductsQuery({});
  const { data: customersData, isLoading: isCustomersLoading } = useGetCustomersQuery({ page: 0, size: 100 });

  // 1. Total Products Count
  const totalProducts = summary?.totalProducts ?? productsData?.length ?? 0;

  // 2. RFQ List & Total RFQs Count
  const rfqList = useMemo(() => rfqData?.rfqs || rfqData?.content || [], [rfqData]);
  const totalRfqs = rfqList.length;

  // 3. Total Quotations Count
  const totalQuotations = useMemo(() => {
    if (typeof summary?.totalQuotationSent === 'number') {
      return summary.totalQuotationSent;
    }
    const rfqIds = new Set(rfqList.map((item: any) => String(item.id || item.rfqId)));
    const quotedItems = rfqList.filter((item: any) => {
      const id = item.id || item.rfqId;
      const hasLocalQuote = Boolean(
        id &&
          rfqIds.has(String(id)) &&
          typeof window !== 'undefined' &&
          (JSON.parse(localStorage.getItem('anusha_admin_rfq_quotes') || '{}')[id] ||
            JSON.parse(localStorage.getItem('kfpcl_admin_rfq_quotes') || '{}')[id]),
      );
      const status = getRfqStatus(item, hasLocalQuote);
      return status === 'Quoted' || status === 'Accepted';
    });
    return quotedItems.length;
  }, [summary, rfqList]);

  // 5. Total Buyers Count
  const totalBuyers = customersData?.customers?.length ?? 0;

  const dashboardFields = fields.map((field) => {
    let value: number | string = 0;
    let loading = isSummaryLoading;

    if (field.label === 'Total Products') {
      value = totalProducts;
      loading = isSummaryLoading && isProductsLoading;
    } else if (field.label === 'Total Quotations') {
      value = totalQuotations;
      loading = isSummaryLoading && isRfqsLoading;
    } else if (field.label === 'Total Buyers') {
      value = totalBuyers;
      loading = isSummaryLoading && isCustomersLoading;
    } else if (field.label === 'Total RFQs') {
      value = totalRfqs;
      loading = isSummaryLoading && isRfqsLoading;
    }

    return { ...field, value, loading };
  });

  const productStatuses = useMemo(() => {
    const products = Array.isArray(productsData) ? productsData : [];
    const getStock = (product: any) =>
      (product.variants ?? []).reduce((total: number, variant: any) => total + (Number(variant.stock) || 0), 0);

    return [
      {
        label: 'Active',
        value: products.filter((product: any) => product.isActive !== false && product.active !== false).length,
        color: '#10b981',
        icon: CheckCircle,
      },
      {
        label: 'Inactive',
        value: products.filter((product: any) => product.isActive === false || product.active === false).length,
        color: '#64748b',
        icon: Cancel,
      },
      {
        label: 'Low stock',
        value: products.filter((product: any) => {
          const stock = getStock(product);
          return stock > 0 && stock <= 10;
        }).length,
        color: '#f59e0b',
        icon: WarningAmber,
      },
      {
        label: 'Out of stock',
        value: products.filter((product: any) => getStock(product) === 0).length,
        color: '#ef4444',
        icon: Inventory2,
      },
    ];
  }, [productsData]);

  const rfqStatuses = useMemo(() => {
    const counts = { Pending: 0, Quoted: 0, Accepted: 0, Rejected: 0 };
    rfqList.forEach((rfq: any) => {
      const status = getRfqStatus(rfq, false);
      if (status === 'Accepted') counts.Accepted += 1;
      else if (status === 'Rejected') counts.Rejected += 1;
      else if (status === 'Quoted') counts.Quoted += 1;
      else counts.Pending += 1;
    });

    return [
      { label: 'Pending', value: counts.Pending, color: '#f59e0b', icon: PendingActions },
      { label: 'Quoted', value: counts.Quoted, color: '#3b82f6', icon: LocalOffer },
      { label: 'Accepted', value: counts.Accepted, color: '#10b981', icon: CheckCircle },
      { label: 'Rejected', value: counts.Rejected, color: '#ef4444', icon: Cancel },
    ];
  }, [rfqList]);

  const statusCard = (
    title: string,
    subtitle: string,
    total: number,
    loading: boolean,
    items: Array<{ label: string; value: number; color: string; icon: any }>,
    accentColor: string
  ) => (
    <Paper
      component={motion.div}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      sx={{
        ...panelSx,
        p: { xs: 2.5, md: 3 },
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justify: 'space-between',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
        '&:hover': {
          borderColor: alpha(accentColor, 0.5),
          boxShadow: isDark
            ? `0 20px 45px -10px ${alpha(accentColor, 0.3)}, 0 0 20px ${alpha(accentColor, 0.15)}`
            : `0 20px 45px -10px ${alpha(accentColor, 0.2)}, 0 4px 16px ${alpha(accentColor, 0.1)}`,
          '& .card-header-chip': {
            bgcolor: alpha(accentColor, isDark ? 0.25 : 0.15),
            color: accentColor,
            borderColor: alpha(accentColor, 0.4),
          },
        },
      }}
    >
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2.5 }}>
          <Box>
            <Typography variant="h6" fontWeight={900} sx={{ letterSpacing: '-0.02em' }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
              {subtitle}
            </Typography>
          </Box>
          <Chip
            className="card-header-chip"
            label={loading ? 'Loading' : `${total} total`}
            size="small"
            variant="outlined"
            sx={{
              fontWeight: 800,
              fontSize: '0.78rem',
              borderRadius: 2,
              px: 0.5,
              transition: 'all 0.25s ease',
              borderColor: 'transparent',
              bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(79,70,229,0.08)',
            }}
          />
        </Stack>

        <Stack spacing={2}>
          {items.map((item) => {
            const Icon = item.icon;
            const percent = total > 0 ? (item.value / total) * 100 : 0;
            return (
              <Box
                key={item.label}
                sx={{
                  p: 1.25,
                  borderRadius: 2.5,
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'default',
                  '&:hover': {
                    bgcolor: alpha(item.color, isDark ? 0.14 : 0.06),
                    transform: 'translateX(6px)',
                    '& .status-icon-box': {
                      transform: 'scale(1.15) rotate(4deg)',
                      bgcolor: alpha(item.color, isDark ? 0.3 : 0.2),
                    },
                    '& .status-value': {
                      color: item.color,
                      transform: 'scale(1.05)',
                    },
                  },
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.85 }}>
                  <Box
                    className="status-icon-box"
                    sx={{
                      width: 32,
                      height: 32,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: 2,
                      color: item.color,
                      bgcolor: alpha(item.color, isDark ? 0.18 : 0.1),
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Icon sx={{ fontSize: 18 }} />
                  </Box>
                  <Typography variant="body2" fontWeight={700} sx={{ flex: 1 }}>
                    {item.label}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      {loading ? '—' : `${percent.toFixed(0)}%`}
                    </Typography>
                    <Typography
                      className="status-value"
                      variant="body2"
                      fontWeight={900}
                      sx={{ minWidth: 24, textAlign: 'right', transition: 'all 0.2s ease' }}
                    >
                      {loading ? '—' : item.value}
                    </Typography>
                  </Stack>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={loading ? 0 : percent}
                  sx={{
                    height: 7,
                    borderRadius: 99,
                    bgcolor: alpha(item.color, isDark ? 0.12 : 0.08),
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 99,
                      background: `linear-gradient(90deg, ${item.color}, ${alpha(item.color, 0.8)})`,
                    },
                  }}
                />
              </Box>
            );
          })}
        </Stack>
      </Box>
    </Paper>
  );

  return (
    <Box sx={{ width: '100%', minWidth: 0, display: 'grid', gap: { xs: 2.5, md: 3.5 } }}>

      {/* Header */}
      <Paper sx={{ ...panelSx, p: { xs: 2.5, md: 3 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
          <Box>
            <Typography variant="h5" fontWeight={900} sx={{ letterSpacing: '-.035em' }}>
              Admin Dashboard
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {dayjs().format('dddd, DD MMMM YYYY')} · Operational overview & real-time analytics
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Platform Overview Metric Cards */}
      <Box>
        <Typography variant="overline" color="text.secondary" fontWeight={800} letterSpacing={1.2}>
          Platform Overview
        </Typography>
        <Grid container spacing={2.5} sx={{ mt: 0.25, alignItems: 'stretch' }}>
          {dashboardFields.map((field, index) => {
            const Icon = field.icon;
            return (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={field.label}>
                <Paper
                  component={motion.div}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06, duration: 0.3 }}
                  sx={{
                    ...panelSx,
                    height: '100%',
                    minHeight: 180,
                    p: { xs: 2.5, md: 2.75 },
                    display: 'flex',
                    flexDirection: 'column',
                    justify: 'space-between',
                    borderTop: `4px solid ${field.color}`,
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    '&:hover': {
                      transform: 'translateY(-6px)',
                      boxShadow: isDark
                        ? `0 18px 40px -5px ${alpha(field.color, 0.35)}, 0 0 20px ${alpha(field.color, 0.2)}`
                        : `0 20px 45px -5px ${alpha(field.color, 0.25)}, 0 4px 14px ${alpha(field.color, 0.15)}`,
                      borderTopColor: field.color,
                      borderColor: alpha(field.color, 0.5),
                      '& .metric-icon-box': {
                        transform: 'scale(1.15) rotate(5deg)',
                        bgcolor: alpha(field.color, isDark ? 0.3 : 0.2),
                      },
                      '& .metric-value': {
                        color: field.color,
                      },
                    },
                  }}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="overline" color="text.secondary" fontWeight={800} letterSpacing={0.8}>
                      {field.label}
                    </Typography>
                    <Box
                      className="metric-icon-box"
                      sx={{
                        width: 44,
                        height: 44,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: 2.5,
                        color: field.color,
                        bgcolor: alpha(field.color, isDark ? 0.18 : 0.1),
                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      }}
                    >
                      <Icon fontSize="small" />
                    </Box>
                  </Stack>

                  <Box sx={{ mt: 2 }}>
                    <Typography
                      className="metric-value"
                      variant="h3"
                      fontWeight={900}
                      sx={{ letterSpacing: '-.05em', color: 'text.primary', transition: 'color 0.25s ease' }}
                    >
                      {field.loading ? '…' : field.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', fontWeight: 600 }}>
                      {field.helper}
                    </Typography>
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Operations Status */}
      <Box>
        <Typography variant="overline" color="text.secondary" fontWeight={800} letterSpacing={1.2}>
          Operations Status
        </Typography>
        <Grid container spacing={2.5} sx={{ mt: 0.25, alignItems: 'stretch' }}>
          <Grid size={{ xs: 12, lg: 6 }}>
            {statusCard(
              'Product Status',
              'Catalogue health at a glance',
              productsData?.length ?? 0,
              isProductsLoading,
              productStatuses,
              '#6366f1'
            )}
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            {statusCard(
              'RFQ Status',
              'Buyer request pipeline',
              rfqList.length,
              isRfqsLoading,
              rfqStatuses,
              '#f59e0b'
            )}
          </Grid>
        </Grid>
      </Box>

    </Box>
  );
}
