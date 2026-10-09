import { useState, useMemo, useEffect, type ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Typography,
  Button,
  Chip,
  Card,
  CardMedia,
  Stack,
  TextField,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Close as CloseIcon,
  Image as ImageIcon,
  Videocam as VideocamIcon,
} from '@mui/icons-material';
import {
  useGetAdminBannersQuery,
  useCreateBannerMutation,
  useToggleBannerStatusMutation,
  useDeleteBannerMutation,
  useUpdateBannerMutation,
  Banner,
} from '../api/bannersApi';
import { GlassBadge, GlassCard } from '../../../components/glassmorphism/GlassComponents';
import { SkeletonPageHeader, SkeletonTable } from '../../../components/skeletons/LoadingSkeletons';
import EmptyState from '../../../components/empty-state/EmptyState';
import { useErrorHandler } from '../../../hooks/useErrorHandler';
import { toast } from '../../../components/toast/ToastContainer';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { useGetCategoriesQuery } from '../../category/components/api/categoryApi';
import {
  useGetProductsQuery,
  useUploadCatalogImageMutation,
  resolveCatalogImageUrl,
} from '../../products/api/productApi';
import { MenuItem, Select, Autocomplete, CircularProgress } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useAppTheme } from '../../../contexts/ThemeContext';

interface BannerFormData {
  name: string;
  overlayTitle: string;
  subtitle: string;
  ctaText: string;
  ctaSecondary: string;
  targetUrl: string;
  imageUrl: string;
  actionType: string;
  actionValue: string;
  displayOrder: number;
  targetApp: 'CUSTOMER' | 'BOTH';
  image: File | null;
  video: File | null;
}

export default function BannersPage() {
  const theme = useTheme();
  const { isDark } = useAppTheme();
  const { handleError } = useErrorHandler();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [filterApp, setFilterApp] = useState<'all' | 'CUSTOMER' | 'BOTH'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState<BannerFormData>({
    name: '',
    overlayTitle: '',
    subtitle: '',
    ctaText: 'Shop Now',
    ctaSecondary: 'Explore Categories',
    targetUrl: '',
    imageUrl: '',
    actionType: 'NONE',
    actionValue: '',
    displayOrder: 1,
    targetApp: 'CUSTOMER',
    image: null,
    video: null,
  });

  const { data, isLoading, isError, error } = useGetAdminBannersQuery();
  const [createBanner, { isLoading: isCreating }] = useCreateBannerMutation();
  const [updateBanner, { isLoading: isUpdating }] = useUpdateBannerMutation();
  const [toggleStatus, { isLoading: isToggling }] = useToggleBannerStatusMutation();
  const [deleteBanner] = useDeleteBannerMutation();
  const [uploadCatalogImage] = useUploadCatalogImageMutation();

  const banners = useMemo(() => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.banners)) return data.banners;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.content)) return data.content;
    return [];
  }, [data]);

  const filteredBanners = useMemo(() => {
    return banners
      .filter((banner) => {
        const matchesSearch =
          (banner.name || banner.title || '').toLowerCase().includes(search.toLowerCase()) ||
          (banner.targetUrl && banner.targetUrl.toLowerCase().includes(search.toLowerCase()));
        const matchesStatus =
          filterStatus === 'all'
            ? true
            : filterStatus === 'active'
              ? banner.isActive
              : !banner.isActive;
        const matchesApp =
          filterApp === 'all' ? true : (banner.targetApp || 'CUSTOMER') === filterApp;
        return matchesSearch && matchesStatus && matchesApp;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [banners, search, filterStatus, filterApp]);

  const activeCount = useMemo(() => banners.filter((banner) => banner.isActive).length, [banners]);
  const videoCount = useMemo(
    () => banners.filter((banner) => Boolean(banner.videoUrl)).length,
    [banners],
  );
  const linkedCount = useMemo(
    () => banners.filter((banner) => banner.actionType && banner.actionType !== 'NONE').length,
    [banners],
  );

  useEffect(() => {
    if (isError && error) {
      handleError(error);
    }
  }, [isError, error, handleError]);

  const handleOpenCreate = () => {
    setEditingBanner(null);
    setFormData({
      name: '',
      overlayTitle: '',
      subtitle: '',
      ctaText: '',
      ctaSecondary: '',
      targetUrl: '',
      imageUrl: '',
      actionType: 'NONE',
      actionValue: '',
      displayOrder: banners.length + 1,
      targetApp: 'CUSTOMER',
      image: null,
      video: null,
    });
    setImagePreview(null);
    setVideoPreview(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      name: banner.name || banner.title || '',
      overlayTitle: banner.overlayTitle || '',
      subtitle: banner.subtitle || '',
      ctaText: banner.ctaText || '',
      ctaSecondary: banner.ctaSecondary || '',
      targetUrl: banner.targetUrl || '',
      imageUrl: banner.imageUrl || '',
      actionType: banner.actionType || 'NONE',
      actionValue: banner.actionValue || '',
      displayOrder: banner.displayOrder,
      targetApp: (banner.targetApp as 'CUSTOMER' | 'BOTH') || 'CUSTOMER',
      image: null,
      video: null,
    });
    setImagePreview(banner.imageUrl);
    setVideoPreview(banner.videoUrl);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingBanner(null);
    setImagePreview(null);
    setVideoPreview(null);
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, image: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, video: file });
      setVideoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error('Banner name is required');
      return;
    }

    let finalImageUrl = formData.imageUrl.trim();

    if (formData.image) {
      try {
        const uploadRes = await uploadCatalogImage({
          file: formData.image,
          type: 'BANNER',
        }).unwrap();
        const uploadedUrl = resolveCatalogImageUrl(uploadRes);
        if (uploadedUrl) {
          finalImageUrl = uploadedUrl;
        }
      } catch (uploadErr) {
        console.warn('Catalog image upload failed for banner', uploadErr);
      }
    }

    if (!finalImageUrl && !formData.image) {
      toast.error('Please upload a banner image or provide an image URL');
      return;
    }

    let body: any;
    if (formData.image && !finalImageUrl) {
      const fd = new FormData();
      fd.append('title', formData.name.trim());
      fd.append('name', formData.name.trim());
      if (formData.overlayTitle.trim()) fd.append('overlayTitle', formData.overlayTitle.trim());
      if (formData.subtitle.trim()) fd.append('subtitle', formData.subtitle.trim());
      if (formData.ctaText.trim()) fd.append('ctaText', formData.ctaText.trim());
      if (formData.ctaSecondary.trim()) fd.append('ctaSecondary', formData.ctaSecondary.trim());
      if (formData.targetUrl.trim()) fd.append('targetUrl', formData.targetUrl.trim());
      fd.append('position', String(formData.displayOrder));
      fd.append('displayOrder', String(formData.displayOrder));
      fd.append('order', String(formData.displayOrder));
      const activeVal = editingBanner ? (editingBanner.active ?? editingBanner.isActive ?? true) : true;
      fd.append('active', String(activeVal));
      fd.append('isActive', String(activeVal));
      fd.append('file', formData.image);
      fd.append('image', formData.image);
      fd.append('bannerImage', formData.image);
      body = fd;
    } else {
      body = {
        title: formData.name.trim(),
        name: formData.name.trim(),
        overlayTitle: formData.overlayTitle.trim(),
        subtitle: formData.subtitle.trim(),
        ctaText: formData.ctaText.trim(),
        ctaSecondary: formData.ctaSecondary.trim(),
        imageUrl: finalImageUrl,
        targetUrl: formData.targetUrl.trim() || undefined,
        position: Number(formData.displayOrder),
        displayOrder: Number(formData.displayOrder),
        order: Number(formData.displayOrder),
        active: editingBanner ? (editingBanner.active ?? editingBanner.isActive ?? true) : true,
        isActive: editingBanner ? (editingBanner.active ?? editingBanner.isActive ?? true) : true,
      };
    }

    try {
      if (editingBanner) {
        await updateBanner({ id: editingBanner.id, body }).unwrap();
        toast.success('Banner updated successfully');
      } else {
        await createBanner(body).unwrap();
        toast.success('Banner created successfully');
      }
      handleCloseModal();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.error || err?.error || err?.message || 'Failed to save banner';
      toast.error(msg);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      await toggleStatus({ id, isActive: !currentStatus, active: !currentStatus }).unwrap();
      toast.success(`Banner ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteBanner(deleteId).unwrap();
      toast.success('Banner deleted successfully');
      setDeleteId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete banner');
    }
  };

  const getActionChipLabel = (banner: Banner) => {
    if (!banner.actionType || banner.actionType === 'NONE') {
      return null;
    }

    return banner.actionValue ? `${banner.actionType}: ${banner.actionValue}` : banner.actionType;
  };

  if (isLoading) {
    return (
      <Box sx={{ p: 4 }}>
        <SkeletonPageHeader />
        <SkeletonTable />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, display: 'grid', gap: { xs: 2.5, lg: 3 } }}>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <GlassCard
          sx={{
            p: { xs: 2.25, md: 2.75 },
            background: isDark
              ? 'linear-gradient(180deg, rgba(15,23,42,0.94) 0%, rgba(15,23,42,0.88) 100%)'
              : 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(245,247,255,0.98) 55%, rgba(238,242,255,0.96) 100%)',
            border: `1px solid ${alpha(theme.palette.primary.main, isDark ? 0.24 : 0.12)}`,
            boxShadow: isDark
              ? '0 24px 48px rgba(2,6,23,0.34)'
              : '0 22px 40px rgba(79,70,229,0.10)',
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gap: 2.25,
            }}
          >
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  lineHeight: 1.15,
                  fontSize: { xs: '1.45rem', md: '1.85rem' },
                  maxWidth: 760,
                }}
              >
                Better banner alignment and cleaner management controls
              </Typography>
            </Box>
            <Box sx={{ display: 'grid', gap: 1.5 }}>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenCreate}
                sx={{
                  px: 2.75,
                  py: 1.1,
                  borderRadius: 999,
                  minWidth: { xs: '100%', sm: 210 },
                  fontWeight: 700,
                }}
              >
                Create Banner
              </Button>

              <Box
                sx={{
                  display: 'grid',
                  gap: 1.25,
                  gridTemplateColumns: {
                    xs: 'repeat(2, minmax(0, 1fr))',
                    lg: 'repeat(4, minmax(0, 1fr))',
                  },
                }}
              >
                {[
                  { label: 'Total', value: banners.length, tone: theme.palette.primary.main },
                  { label: 'Active', value: activeCount, tone: theme.palette.success.main },
                  { label: 'Linked', value: linkedCount, tone: theme.palette.info.main },
                  { label: 'Video', value: videoCount, tone: theme.palette.warning.main },
                ].map((item) => (
                  <Box
                    key={item.label}
                    sx={{
                      p: 1.6,
                      borderRadius: 3,
                      border: `1px solid ${alpha(item.tone, isDark ? 0.24 : 0.16)}`,
                      background: isDark
                        ? `linear-gradient(180deg, ${alpha(item.tone, 0.12)} 0%, rgba(15,23,42,0.72) 100%)`
                        : `linear-gradient(180deg, rgba(255,255,255,0.92) 0%, ${alpha(item.tone, 0.08)} 100%)`,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      cursor: 'pointer',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: item.tone,
                        boxShadow: `0 10px 24px -4px ${alpha(item.tone, isDark ? 0.45 : 0.25)}`,
                        background: isDark
                          ? `linear-gradient(180deg, ${alpha(item.tone, 0.22)} 0%, rgba(15,23,42,0.88) 100%)`
                          : `linear-gradient(180deg, rgba(255,255,255,1) 0%, ${alpha(item.tone, 0.14)} 100%)`,
                      },
                    }}
                  >
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      {item.label}
                    </Typography>
                    <Typography variant="h5" sx={{ mt: 0.4, fontWeight: 800, color: item.tone }}>
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </GlassCard>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', xl: 'minmax(0, 1fr) auto auto' },
            p: 2.25,
            background: isDark
              ? 'linear-gradient(180deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.88) 100%)'
              : 'linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(238,242,255,0.92) 100%)',
            backdropFilter: 'blur(14px)',
            borderRadius: 4,
            border: `1px solid ${alpha('#4f46e5', isDark ? 0.24 : 0.12)}`,
            alignItems: 'center',
            boxShadow: isDark
              ? '0 18px 36px rgba(2,8,23,0.24)'
              : '0 14px 28px rgba(79,70,229,0.08)',
          }}
        >
          <TextField
            placeholder="Search banners by name or link..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
            sx={{
              minWidth: 250,
              '& .MuiOutlinedInput-root': {
                borderRadius: 999,
                background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.90)',
              },
            }}
          />

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.5,
              alignItems: 'center',
              justifyContent: { xl: 'flex-end' },
            }}
          >
            {/* Status filter */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {(['all', 'active', 'inactive'] as const).map((status) => {
                const isActive = filterStatus === status;
                return (
                  <Button
                    key={status}
                    size="small"
                    onClick={() => setFilterStatus(status)}
                    sx={{
                      borderRadius: 999,
                      textTransform: 'capitalize',
                      px: 2.2,
                      py: 0.6,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      transition: 'all 0.2s ease',
                      ...(isActive
                        ? {
                            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                            color: '#ffffff',
                            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
                          }
                        : {
                            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(241,245,249,0.8)',
                            color: isDark ? '#94a3b8' : '#64748b',
                            '&:hover': {
                              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(226,232,240,1)',
                            },
                          }),
                    }}
                  >
                    {status}
                  </Button>
                );
              })}
            </Box>

            {/* Target App filter */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {(
                [
                  { value: 'all', label: 'All Apps' },
                  { value: 'CUSTOMER', label: 'Customer' },
                  { value: 'BOTH', label: 'Both' },
                ] as const
              ).map((app) => {
                const isActive = filterApp === app.value;
                return (
                  <Button
                    key={app.value}
                    size="small"
                    onClick={() => setFilterApp(app.value)}
                    sx={{
                      borderRadius: 999,
                      textTransform: 'none',
                      px: 2.2,
                      py: 0.6,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      transition: 'all 0.2s ease',
                      ...(isActive
                        ? {
                            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                            color: '#ffffff',
                            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
                          }
                        : {
                            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(241,245,249,0.8)',
                            color: isDark ? '#94a3b8' : '#64748b',
                            border: `1px solid ${app.value === 'CUSTOMER' ? 'rgba(245,158,11,0.3)' : app.value === 'BOTH' ? 'rgba(99,102,241,0.3)' : 'transparent'}`,
                            '&:hover': {
                              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(226,232,240,1)',
                            },
                          }),
                    }}
                  >
                    {app.label}
                  </Button>
                );
              })}
            </Box>
          </Box>
        </Box>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <GlassCard sx={{ p: { xs: 2, md: 3 }, display: 'grid', gap: 2.5 }}>
        {filteredBanners.length === 0 ? (
          <EmptyState
            type={search ? 'not-found' : 'empty'}
            title={search ? 'No banners found' : 'No banners yet'}
            description={
              search ? `No results for "${search}"` : 'Create your first banner to get started'
            }
            actionLabel={!search ? 'Create Banner' : undefined}
            onAction={!search ? handleOpenCreate : undefined}
          />
        ) : (
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Creative Library
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 0.4 }}>
                  Showing {filteredBanners.length} of {banners.length} banners
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <GlassBadge statusColor={theme.palette.success.main}>
                  {activeCount} active
                </GlassBadge>
                <GlassBadge statusColor={theme.palette.info.main}>
                  {linkedCount} linked
                </GlassBadge>
                <GlassBadge statusColor={theme.palette.warning.main}>
                  {videoCount} video
                </GlassBadge>
              </Stack>
            </Box>

              <Box
                sx={{
                  display: 'grid',
                  gap: 2.5,
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(320px, 1fr))' },
                }}
              >
                <AnimatePresence mode="popLayout">
                  {filteredBanners.map((banner, index) => (
                    <Box key={banner.id}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        style={{ height: '100%' }}
                      >
                        <Card
                          sx={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 3,
                            overflow: 'hidden',
                            boxShadow: isDark
                              ? '0 12px 28px rgba(2,8,23,0.32)'
                              : '0 8px 24px rgba(15,23,42,0.06)',
                            position: 'relative',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            background: isDark
                              ? 'linear-gradient(180deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.9) 100%)'
                              : 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.98) 100%)',
                            border: `1px solid ${alpha(
                              banner.isActive ? theme.palette.primary.main : '#94a3b8',
                              isDark ? 0.22 : 0.12,
                            )}`,
                            '&:hover': {
                              transform: 'translateY(-4px)',
                              boxShadow: isDark
                                ? '0 20px 40px rgba(2,8,23,0.48)'
                                : '0 16px 36px rgba(15,23,42,0.12)',
                            },
                          }}
                        >
                          {/* Media Preview */}
                          <Box sx={{ position: 'relative', aspectRatio: '16 / 10', overflow: 'hidden' }}>
                            <CardMedia
                              component={banner.videoUrl ? 'video' : 'img'}
                              src={banner.videoUrl || banner.imageUrl}
                              alt={banner.name}
                              sx={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                backgroundColor: isDark ? 'rgba(15,23,42,0.75)' : '#f8fafc',
                              }}
                              controls={!!banner.videoUrl}
                            />
                            {/* Dark Gradient Overlay for Text */}
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: 0,
                                background:
                                  'linear-gradient(to top, rgba(15,23,42,0.94) 0%, rgba(15,23,42,0.6) 55%, rgba(0,0,0,0.15) 100%)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-end',
                                p: 2,
                                zIndex: 1,
                                pointerEvents: 'none',
                              }}
                            >
                              <Typography
                                variant="subtitle1"
                                sx={{
                                  fontWeight: 800,
                                  color: '#ffffff',
                                  fontSize: { xs: '0.875rem', sm: '1.025rem' },
                                  lineHeight: 1.25,
                                  textShadow: '0 2px 8px rgba(0,0,0,0.8)',
                                  mb: banner.subtitle ? 0.5 : 1,
                                }}
                              >
                                {banner.overlayTitle || banner.name || banner.title}
                              </Typography>

                              {banner.subtitle && (
                                <Typography
                                  variant="body2"
                                  sx={{
                                    color: 'rgba(255, 255, 255, 0.92)',
                                    fontSize: { xs: '0.7rem', sm: '0.775rem' },
                                    lineHeight: 1.3,
                                    textShadow: '0 1px 4px rgba(0,0,0,0.7)',
                                    mb: 1.25,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                  }}
                                >
                                  {banner.subtitle}
                                </Typography>
                              )}

                              {(banner.ctaText || banner.ctaSecondary) && (
                                <Stack direction="row" spacing={1} sx={{ pointerEvents: 'auto' }}>
                                  {banner.ctaText && (
                                    <Box
                                      sx={{
                                        px: 1.5,
                                        py: 0.4,
                                        borderRadius: 999,
                                        background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '0.7rem',
                                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.4)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      {banner.ctaText}
                                    </Box>
                                  )}
                                  {banner.ctaSecondary && (
                                    <Box
                                      sx={{
                                        px: 1.5,
                                        py: 0.4,
                                        borderRadius: 999,
                                        background: 'rgba(255, 255, 255, 0.22)',
                                        backdropFilter: 'blur(8px)',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        fontSize: '0.7rem',
                                        border: '1px solid rgba(255, 255, 255, 0.4)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      {banner.ctaSecondary}
                                    </Box>
                                  )}
                                </Stack>
                              )}
                            </Box>

                            <Chip
                              label={banner.videoUrl ? 'Video' : 'Image'}
                              size="small"
                              sx={{
                                position: 'absolute',
                                top: 14,
                                left: 14,
                                height: 26,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '8px',
                                px: 1.25,
                                background: 'rgba(15,23,42,0.85)',
                                backdropFilter: 'blur(8px)',
                                color: 'white',
                                fontWeight: 700,
                                fontSize: '0.725rem',
                                border: '1px solid rgba(255,255,255,0.18)',
                                zIndex: 2,
                                '& .MuiChip-label': {
                                  px: 0.75,
                                },
                              }}
                            />
                            <Chip
                              label={banner.isActive ? 'Active' : 'Inactive'}
                              size="small"
                              sx={{
                                position: 'absolute',
                                top: 14,
                                right: 14,
                                height: 26,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '8px',
                                px: 1.25,
                                background: banner.isActive
                                  ? 'rgba(16,185,129,0.92)'
                                  : 'rgba(100,116,139,0.92)',
                                backdropFilter: 'blur(8px)',
                                color: 'white',
                                fontWeight: 700,
                                fontSize: '0.725rem',
                                border: '1px solid rgba(255,255,255,0.22)',
                                zIndex: 2,
                                '& .MuiChip-label': {
                                  px: 0.75,
                                },
                              }}
                            />
                          </Box>

                          <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.5, flexGrow: 1 }}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ fontSize: '1rem' }}>
                                {banner.name || banner.title}
                              </Typography>
                              <Typography
                                variant="body2"
                                color={banner.targetUrl ? 'primary.main' : 'text.secondary'}
                                sx={{ display: 'block', mt: 0.25, fontSize: '0.825rem' }}
                                noWrap
                              >
                                {banner.targetUrl || 'No target URL provided'}
                              </Typography>
                            </Box>

                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 'auto' }}>
                              {getActionChipLabel(banner) ? (
                                <Chip
                                  label={getActionChipLabel(banner)}
                                  size="small"
                                  variant="outlined"
                                  color="secondary"
                                  sx={{ borderRadius: '6px', height: 24, fontSize: '0.75rem', fontWeight: 600 }}
                                />
                              ) : null}
                              <Chip
                                label={
                                  banner.targetApp === 'BOTH'
                                    ? 'Both Apps'
                                    : 'Customer App'
                                }
                                size="small"
                                sx={{
                                  borderRadius: '6px',
                                  height: 24,
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  background:
                                    banner.targetApp === 'BOTH'
                                      ? 'rgba(99,102,241,0.12)'
                                      : 'rgba(245,158,11,0.12)',
                                  color:
                                    banner.targetApp === 'BOTH'
                                      ? '#4f46e5'
                                      : '#b45309',
                                  border: `1px solid ${
                                    banner.targetApp === 'BOTH'
                                      ? 'rgba(99,102,241,0.25)'
                                      : 'rgba(245,158,11,0.25)'
                                  }`,
                                }}
                              />
                            </Stack>

                            {/* Actions */}
                            <Box
                              sx={{
                                pt: 1.5,
                                borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
                                display: 'grid',
                                gap: 1,
                                gridTemplateColumns: '1fr 1fr auto',
                                alignItems: 'center',
                              }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<EditIcon sx={{ fontSize: 16 }} />}
                                onClick={() => handleOpenEdit(banner)}
                                sx={{
                                  borderRadius: '10px',
                                  fontWeight: 700,
                                  height: 38,
                                  fontSize: '0.825rem',
                                  textTransform: 'none',
                                  minWidth: 0,
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color={banner.isActive ? 'warning' : 'success'}
                                startIcon={
                                  banner.isActive ? <VisibilityOffIcon sx={{ fontSize: 16 }} /> : <VisibilityIcon sx={{ fontSize: 16 }} />
                                }
                                onClick={() => handleToggleStatus(banner.id, banner.isActive)}
                                disabled={isToggling}
                                sx={{
                                  borderRadius: '10px',
                                  fontWeight: 700,
                                  height: 38,
                                  fontSize: '0.825rem',
                                  textTransform: 'none',
                                  minWidth: 0,
                                }}
                              >
                                {banner.isActive ? 'Hide' : 'Show'}
                              </Button>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setDeleteId(banner.id)}
                                sx={{
                                  border: '1px solid',
                                  borderColor: alpha(theme.palette.error.main, 0.3),
                                  borderRadius: '10px',
                                  width: 38,
                                  height: 38,
                                  flexShrink: 0,
                                  '&:hover': {
                                    backgroundColor: alpha(theme.palette.error.main, 0.1),
                                    borderColor: theme.palette.error.main,
                                  },
                                }}
                              >
                                <DeleteIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Box>
                          </Box>
                        </Card>
                      </motion.div>
                    </Box>
                  ))}
                </AnimatePresence>
              </Box>
            </>
          )}
        </GlassCard>
      </motion.div>

      {/* Create/Edit Modal */}
      <Dialog
        open={modalOpen}
        onClose={handleCloseModal}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
            borderRadius: 4,
            background: isDark
              ? 'linear-gradient(180deg, rgba(30,41,59,0.96) 0%, rgba(15,23,42,0.94) 100%)'
              : 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(20px)',
            border: `1px solid ${alpha('#4f46e5', isDark ? 0.22 : 0.1)}`,
            },
          },
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" fontWeight={700}>
              {editingBanner ? 'Edit Banner' : 'Create New Banner'}
            </Typography>
            <IconButton onClick={handleCloseModal}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <TextField
              label="Banner Name *"
              fullWidth
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <TextField
              label="Overlay Title (Appears on Image)"
              fullWidth
              placeholder="Fresh Products. Trusted Sources. Better Prices."
              value={formData.overlayTitle}
              onChange={(e) => setFormData({ ...formData, overlayTitle: e.target.value })}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <TextField
              label="Subtitle (Appears on Image)"
              fullWidth
              multiline
              rows={2}
              placeholder="Discover quality groceries and food products from verified farmers and suppliers, all in one place."
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Primary CTA Text"
                fullWidth
                placeholder="Shop Now"
                value={formData.ctaText}
                onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
              <TextField
                label="Secondary CTA Text"
                fullWidth
                placeholder="Explore Categories"
                value={formData.ctaSecondary}
                onChange={(e) => setFormData({ ...formData, ctaSecondary: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
            </Stack>

            <TextField
              label="Target URL (Optional)"
              fullWidth
              placeholder="https://..."
              value={formData.targetUrl}
              onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <TextField
              label="Display Order *"
              type="number"
              fullWidth
              value={formData.displayOrder}
              onChange={(e) =>
                setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 1 })
              }
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            {/* Target App Selector */}
            <FormControl fullWidth>
              <InputLabel id="target-app-label">Target App *</InputLabel>
              <Select
                labelId="target-app-label"
                value={formData.targetApp}
                label="Target App *"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    targetApp: e.target.value as 'CUSTOMER' | 'BOTH',
                  })
                }
                sx={{ borderRadius: 3 }}
              >
                <MenuItem value="CUSTOMER">Customer App only</MenuItem>
                <MenuItem value="BOTH">Both Apps</MenuItem>
              </Select>
            </FormControl>

            {/* Action Type Selector */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel id="action-type-label">Action Type</InputLabel>
              <Select
                labelId="action-type-label"
                value={formData.actionType}
                label="Action Type"
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    actionType: e.target.value as string,
                    actionValue: '',
                  });
                }}
                sx={{ borderRadius: 3 }}
              >
                <MenuItem value="NONE">None (No Click Action)</MenuItem>
                <MenuItem value="CATEGORY">Category (Redirect to Category)</MenuItem>
                <MenuItem value="PRODUCT">Product (Redirect to Product Details)</MenuItem>
                <MenuItem value="OFFER">Offers Page</MenuItem>
                <MenuItem value="EXTERNAL">External Link (WebView)</MenuItem>
              </Select>
            </FormControl>

            {/* Action Value Selector */}
            {formData.actionType === 'CATEGORY' && (
              <CategorySelectorInternal
                value={formData.actionValue}
                onChange={(val) => setFormData({ ...formData, actionValue: val })}
              />
            )}

            {formData.actionType === 'PRODUCT' && (
              <ProductSelectorInternal
                value={formData.actionValue}
                onChange={(val) => setFormData({ ...formData, actionValue: val })}
              />
            )}

            {formData.actionType === 'EXTERNAL' && (
              <TextField
                label="External URL"
                value={formData.actionValue}
                onChange={(e) => setFormData({ ...formData, actionValue: e.target.value })}
                fullWidth
                placeholder="https://example.com"
                helperText="Full URL for external navigation"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
            )}

            {/* Image Upload */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Banner Image {!editingBanner && '*'}
              </Typography>
              <Button
                component="label"
                variant="outlined"
                fullWidth
                startIcon={<ImageIcon />}
                sx={{
                  borderRadius: 3,
                  py: 2,
                  borderStyle: 'dashed',
                  borderWidth: 2,
                }}
              >
                {formData.image
                  ? formData.image.name
                  : imagePreview
                    ? 'Change Image'
                    : 'Upload Image'}
                <input type="file" accept="image/*" hidden onChange={handleImageChange} />
              </Button>
              {imagePreview && (
                <Box
                  component="img"
                  src={imagePreview}
                  alt="Preview"
                  sx={{
                    width: '100%',
                    maxHeight: 200,
                    objectFit: 'cover',
                    borderRadius: 2,
                    mt: 2,
                  }}
                />
              )}
            </Box>
            <TextField
              label="Public image URL"
              value={formData.imageUrl}
              onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
              placeholder="https://example.com/banner.jpg"
              helperText="The live banner API accepts an image URL, not a local file upload."
              fullWidth
              sx={{ mb: 1.5 }}
            />

            {/* Video Upload */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Banner Video (Optional)
              </Typography>
              <Button
                component="label"
                variant="outlined"
                fullWidth
                startIcon={<VideocamIcon />}
                sx={{
                  borderRadius: 3,
                  py: 2,
                  borderStyle: 'dashed',
                  borderWidth: 2,
                }}
              >
                {formData.video
                  ? formData.video.name
                  : videoPreview
                    ? 'Change Video'
                    : 'Upload Video'}
                <input type="file" accept="video/*" hidden onChange={handleVideoChange} />
              </Button>
              {videoPreview && (
                <Box
                  component="video"
                  src={videoPreview}
                  controls
                  sx={{
                    width: '100%',
                    maxHeight: 200,
                    borderRadius: 2,
                    mt: 2,
                  }}
                />
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={handleCloseModal}
            variant="outlined"
            sx={{ borderRadius: 999, fontWeight: 700 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={
              isCreating ||
              isUpdating ||
              !formData.name.trim()
            }
            sx={{
              borderRadius: 999,
              fontWeight: 700,
            }}
          >
            {isCreating || isUpdating
              ? 'Saving...'
              : editingBanner
                ? 'Update Banner'
                : 'Create Banner'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Banner"
        message="Are you sure you want to permanently delete this banner? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </Box>
  );
}

// --- INTERNAL SELECTORS FOR BannersPage ---

function CategorySelectorInternal({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const { data, isLoading } = useGetCategoriesQuery();
  const categories = data || [];

  return (
    <Autocomplete
      options={categories}
      getOptionLabel={(option) => option.name}
      loading={isLoading}
      value={categories.find((c) => c.id.toString() === value) || null}
      onChange={(_e, newValue) => {
        onChange(newValue ? newValue.id.toString() : '');
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Select Category"
          placeholder="Search categories..."
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {isLoading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
        />
      )}
      fullWidth
    />
  );
}

function ProductSelectorInternal({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const { data, isLoading } = useGetProductsQuery({});
  const products = data || [];

  return (
    <Autocomplete
      options={products}
      getOptionLabel={(option) => option.name}
      loading={isLoading}
      value={products.find((p) => p.id?.toString() === value) || null}
      onChange={(_e, newValue) => {
        onChange(newValue ? newValue.id?.toString() || '' : '');
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Select Product"
          placeholder="Search products..."
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {isLoading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
        />
      )}
      fullWidth
    />
  );
}
