import { useState, useEffect, type ChangeEvent } from 'react';
import {
  Box,
  TextField,
  Button,
  Stack,
  Switch,
  FormControlLabel,
  IconButton,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  useCreateSubCategoryMutation,
  useUpdateSubCategoryMutation,
} from '../api/subCategoryApi';
import { useGetCategoriesQuery } from '../api/categoryApi';
import { toast } from '../../../../components/toast/ToastContainer';

import {
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
  Image as ImageIcon,
} from '@mui/icons-material';

interface Props {
  initialData?: any;
  categoryId: number;
  onSave: () => void;
  onClose: () => void;
}

export default function SubCategoryForm({ initialData, categoryId, onSave, onClose }: Props) {
  const { data: categories = [] } = useGetCategoriesQuery();

  const getInitialCategoryId = () => {
    if (initialData) {
      const catId =
        initialData.categoryId ??
        initialData.category_id ??
        initialData.subCategoryCategoryId ??
        (typeof initialData.category === 'object' ? initialData.category?.id : typeof initialData.category === 'number' ? initialData.category : 0);
      if (catId && Number(catId) > 0) return Number(catId);
    }
    if (categoryId && Number(categoryId) > 0) return Number(categoryId);
    return 0;
  };

  const [selectedCatId, setSelectedCatId] = useState<number>(getInitialCategoryId);

  useEffect(() => {
    if ((!selectedCatId || selectedCatId === 0) && categories.length > 0) {
      if (initialData?.categoryName || initialData?.category_name) {
        const nameMatch = categories.find(
          (c) => c.name?.trim().toLowerCase() === (initialData.categoryName || initialData.category_name)?.trim().toLowerCase(),
        );
        if (nameMatch) {
          setSelectedCatId(nameMatch.id);
          return;
        }
      }
      setSelectedCatId(categories[0].id);
    }
  }, [categories, selectedCatId, initialData]);

  const initialFormData = {
    name: initialData?.name || '',
    description: initialData?.description || '',
    displayOrder: initialData?.displayOrder || 0,
    discount: initialData?.discount || 0,
    imageUrl: initialData?.imageUrl || '',
    videoUrl: initialData?.videoUrl || '',
    isActive: initialData?.isActive ?? true,
  };
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(initialData?.imageUrl);
  const [formData, setFormData] = useState(initialFormData);

  const [createSubCategory, { isLoading: isCreating }] = useCreateSubCategoryMutation();
  const [updateSubCategory, { isLoading: isUpdating }] = useUpdateSubCategoryMutation();

  const isEdit = Boolean(initialData);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleChange = (e: any) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: name === 'displayOrder' || name === 'discount' ? Number(value) : value,
    });
  };

  const handleSubmit = async () => {
    try {
      if (!selectedCatId || selectedCatId === 0) {
        toast.error('Please select a category for this subcategory');
        return;
      }

      const payload = {
        name: formData.name,
        description: formData.description,
        displayOrder: formData.displayOrder,
        discount: formData.discount,
        categoryId: selectedCatId,
        isActive: formData.isActive,
        imageUrl: formData.imageUrl || null,
        videoUrl: formData.videoUrl || null,
      };

      if (!isEdit && !imageFile) {
        toast.error('A subcategory image is required');
        return;
      }

      if (isEdit) {
        await updateSubCategory({
          id: initialData.id,
          subCategory: payload as any,
          image: imageFile || undefined,
        }).unwrap();
        toast.success('SubCategory updated successfully');
      } else {
        await createSubCategory({
          subCategory: payload as any,
          image: imageFile || undefined,
        }).unwrap();
        toast.success('SubCategory created successfully');
      }

      onSave();
    } catch (err: any) {
      console.error('Failed to save subcategory:', err);
      const validationErrors = err?.data?.errors;
      const validationMessage = Array.isArray(validationErrors)
        ? validationErrors.join(', ')
        : typeof validationErrors === 'object' && validationErrors
          ? Object.values(validationErrors).join(', ')
          : validationErrors;
      const message =
        err?.data?.message ||
        err?.data?.error ||
        validationMessage ||
        (typeof err?.data === 'string' ? err.data : null) ||
        err?.error ||
        'Something went wrong while saving the subcategory';
      toast.error(message);
    }
  };

  return (
    <Box mt={1}>
      <Stack spacing={2}>
        <FormControl fullWidth required error={!selectedCatId}>
          <InputLabel>Category</InputLabel>
          <Select
            value={selectedCatId || ''}
            onChange={(e) => setSelectedCatId(Number(e.target.value))}
            label="Category"
          >
            {categories.map((cat) => (
              <MenuItem key={cat.id} value={cat.id}>
                {cat.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          fullWidth
        />

        <TextField
          label="Description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          fullWidth
          multiline
          rows={3}
        />

        <TextField
          label="Display Order"
          name="displayOrder"
          type="number"
          value={formData.displayOrder}
          onChange={handleChange}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
          inputProps={{
            onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur(),
          }}
          fullWidth
          sx={{
            '& input[type=number]': {
              MozAppearance: 'textfield',
            },
            '& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button': {
              WebkitAppearance: 'none',
              margin: 0,
            },
          }}
        />

        <TextField
          label="Discount (%)"
          name="discount"
          type="number"
          value={formData.discount}
          onChange={handleChange}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
          inputProps={{
            onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur(),
          }}
          fullWidth
          sx={{
            '& input[type=number]': {
              MozAppearance: 'textfield',
            },
            '& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button': {
              WebkitAppearance: 'none',
              margin: 0,
            },
          }}
        />

        <Box
          sx={{
            p: 3,
            textAlign: 'center',
            borderRadius: 3,
            borderStyle: 'dashed',
            borderWidth: 2,
            borderColor: imagePreview ? 'primary.main' : 'divider',
            background: imagePreview ? 'rgba(99, 102, 241, 0.05)' : 'transparent',
            transition: 'all 0.3s ease',
          }}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
            id="subcategory-image"
          />

          {imagePreview ? (
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
              <img
                src={imagePreview}
                alt="Preview"
                style={{
                  width: 120,
                  height: 120,
                  objectFit: 'cover',
                  borderRadius: 12,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
              />
              <IconButton
                size="small"
                onClick={() => {
                  setImageFile(null);
                  setImagePreview(undefined);
                }}
                sx={{
                  position: 'absolute',
                  top: -10,
                  right: -10,
                  bgcolor: 'error.main',
                  color: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  '&:hover': { bgcolor: 'error.dark' },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            <label htmlFor="subcategory-image" style={{ cursor: 'pointer' }}>
              <Box sx={{ py: 2 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto',
                    mb: 2,
                  }}
                >
                  <CloudUploadIcon sx={{ color: 'white', fontSize: 32 }} />
                </Box>
                <Typography variant="subtitle2" fontWeight={600} color="primary">
                  Click to upload image
                </Typography>
              </Box>
            </label>
          )}

          {imagePreview && (
            <label htmlFor="subcategory-image">
              <Button
                variant="outlined"
                component="span"
                size="small"
                startIcon={<ImageIcon />}
                sx={{ mt: 2, borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
              >
                Change Image
              </Button>
            </label>
          )}
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  isActive: e.target.checked,
                })
              }
            />
          }
          label="Active"
        />

        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button onClick={onClose} variant="outlined">
            Cancel
          </Button>

          <Button variant="contained" onClick={handleSubmit} disabled={isCreating || isUpdating}>
            {isEdit ? 'Update' : 'Create'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
