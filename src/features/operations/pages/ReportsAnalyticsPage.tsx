import { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Button, Chip, CircularProgress, Divider, MenuItem, Select, Stack, Typography } from '@mui/material';
import { Assessment, Download, TrendingUp } from '@mui/icons-material';
import { GlassCard, GlassPageHeader, GradientText } from '@components/glassmorphism/GlassComponents';
import {
  useGetDashboardSummaryQuery,
  useGetOrderAnalyticsQuery,
  useGetProductPerformanceQuery,
} from '@features/dashboard/api/dashboardApi';

export default function ReportsAnalyticsPage() {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('month');

  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummaryQuery();
  const { data: analytics, isLoading: isAnalyticsLoading } = useGetOrderAnalyticsQuery(period);
  const { data: performance } = useGetProductPerformanceQuery(period);

  const periodLabel = period === 'today' ? 'Today' : period === 'week' ? 'This week' : 'This month';

  const reports = [
    {
      label: 'Gross revenue',
      value: `₹${((summary?.totalIncome ?? 0) / 100000).toFixed(2)}L`,
      change: periodLabel,
      tone: 'success',
    },
    {
      label: 'Orders fulfilled',
      value: (summary?.deliveredTotal ?? analytics?.delivered ?? 0).toLocaleString('en-IN'),
      change: periodLabel,
      tone: 'success',
    },
    {
      label: 'Active buyers',
      value: (summary?.totalCustomers ?? summary?.activeUsers ?? 0).toLocaleString('en-IN'),
      change: 'Active',
      tone: 'success',
    },
    {
      label: 'Total Orders',
      value: (summary?.totalOrders ?? analytics?.total ?? 0).toLocaleString('en-IN'),
      change: periodLabel,
      tone: 'success',
    },
  ];

  const barValues = performance?.topProducts?.length
    ? performance.topProducts.map((p) => Math.min(100, Math.max(15, (p.revenue / (performance.summary.productRevenue || 1)) * 100)))
    : [
        analytics?.placed ?? 0,
        analytics?.confirmed ?? 0,
        analytics?.processing ?? 0,
        analytics?.assigned ?? 0,
        analytics?.delivered ?? 0,
      ];

  const maxVal = Math.max(...barValues, 1);
  const bars = barValues.length
    ? barValues.map((v) => Math.round((v / maxVal) * 100))
    : [0, 0, 0, 0, 0];

  const isLoading = isSummaryLoading || isAnalyticsLoading;

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
        <GlassPageHeader>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} gap={2}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                <GradientText>Reports &amp; Analytics</GradientText>
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Understand marketplace performance with clear, decision-ready insights.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Select size="small" value={period} onChange={(e) => setPeriod(e.target.value as any)}>
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="week">This week</MenuItem>
                <MenuItem value="month">This month</MenuItem>
              </Select>
              <Button variant="contained" startIcon={<Download />}>
                Export
              </Button>
            </Stack>
          </Stack>
        </GlassPageHeader>
      </motion.div>

      {isLoading ? (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 2, mt: 2 }}>
            {reports.map((report) => (
              <GlassCard key={report.label} sx={{ p: 2.5 }}>
                <Typography color="text.secondary" variant="body2">{report.label}</Typography>
                <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>{report.value}</Typography>
                <Chip icon={<TrendingUp />} size="small" label={report.change} color="success" sx={{ mt: 1.5 }} />
              </GlassCard>
            ))}
          </Box>

          <GlassCard sx={{ mt: 2, p: { xs: 2, sm: 3 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="h6" fontWeight={800}>Marketplace performance</Typography>
                <Typography variant="body2" color="text.secondary">Revenue &amp; Order trend · {periodLabel}</Typography>
              </Box>
              <Chip icon={<Assessment />} label="Live snapshot" color="primary" variant="outlined" />
            </Stack>
            <Divider sx={{ my: 2.5 }} />
            <Box sx={{ height: 230, display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, sm: 1.5 }, px: { xs: 0, sm: 2 } }}>
              {bars.map((height, index) => (
                <Box
                  key={index}
                  sx={{
                    flex: 1,
                    minWidth: 12,
                    height: `${Math.max(height, 8)}%`,
                    borderRadius: '8px 8px 3px 3px',
                    background: index === bars.length - 1 ? 'var(--color-accent-grad)' : 'linear-gradient(180deg, rgba(99,102,241,.7), rgba(124,58,237,.22))',
                    transition: 'height .4s ease',
                    '&:hover': { opacity: 0.8, transform: 'translateY(-4px)' },
                  }}
                />
              ))}
            </Box>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary">Start</Typography>
              <Typography variant="caption" color="text.secondary">Current</Typography>
            </Stack>
          </GlassCard>
        </>
      )}
    </Box>
  );
}
