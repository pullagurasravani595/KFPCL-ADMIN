import React from 'react';
import {
  TextField,
  Button,
  Box,
  Checkbox,
  FormControlLabel,
  IconButton,
  Paper,
  Typography,
  Tooltip,
  Divider,
} from '@mui/material';
import { Add as AddIcon, DeleteOutlined as DeleteOutline } from '@mui/icons-material';
import { VariantRequest } from '../types';

interface VariantFormProps {
  variants: VariantRequest[];
  onChange: (variants: VariantRequest[]) => void;
}

export default function VariantForm({ variants, onChange }: VariantFormProps) {
  const addVariant = () => {
    const newVariant: VariantRequest = {
      name: '',
      sku: '',
      price: 0,
      discountPrice: undefined,
      stock: 0,
      isActive: true,
      displayOrder: variants.length + 1,
    };
    onChange([...variants, newVariant]);
  };

  const updateVariant = (index: number, field: keyof VariantRequest, value: any) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const removeVariant = (index: number) => {
    const updated = variants.filter((_, i) => i !== index);
    onChange(updated);
  };

  return (
    <Box sx={{ my: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          Variants ({variants.length})
        </Typography>
        <Button
          variant="outlined"
          size="small"
          startIcon={<AddIcon />}
          onClick={addVariant}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          Add Variant
        </Button>
      </Box>

      {variants.map((variant, index) => (
        <Paper
          key={index}
          variant="outlined"
          sx={{
            p: 2.5,
            mb: 2.5,
            borderRadius: 3,
            borderColor: 'divider',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
            '&:hover': {
              borderColor: 'primary.main',
              boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            },
          }}
        >
          {/* Card Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main">
              Variant #{index + 1}{variant.name ? ` — ${variant.name}` : ''}
            </Typography>
            {variants.length > 1 && (
              <Tooltip title="Remove variant">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => removeVariant(index)}
                  sx={{
                    borderRadius: 2,
                    '&:hover': { bgcolor: 'error.soft' },
                  }}
                >
                  <DeleteOutline fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* 2-Column Responsive Grid Layout */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2,
            }}
          >
            <TextField
              label="Variant Name"
              value={variant.name}
              onChange={(e) => updateVariant(index, 'name', e.target.value)}
              fullWidth
              required
              placeholder="e.g. 500g Pack"
            />
            <TextField
              label="SKU"
              value={variant.sku}
              onChange={(e) => updateVariant(index, 'sku', e.target.value)}
              fullWidth
              required
              placeholder="e.g. SKU-500G"
            />
            <TextField
              label="Price (₹)"
              type="number"
              value={variant.price}
              onChange={(e) => updateVariant(index, 'price', Number(e.target.value))}
              fullWidth
              required
            />
            <TextField
              label="Discount Price (₹)"
              type="number"
              value={variant.discountPrice ?? ''}
              onChange={(e) =>
                updateVariant(
                  index,
                  'discountPrice',
                  e.target.value !== '' ? Number(e.target.value) : undefined,
                )
              }
              fullWidth
              placeholder="Optional"
            />
            <TextField
              label="Stock"
              type="number"
              value={variant.stock}
              onChange={(e) => updateVariant(index, 'stock', Number(e.target.value))}
              fullWidth
              required
            />
            <TextField
              label="Display Order"
              type="number"
              value={variant.displayOrder}
              onChange={(e) => updateVariant(index, 'displayOrder', Number(e.target.value))}
              fullWidth
            />
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={variant.isActive}
                  onChange={(e) => updateVariant(index, 'isActive', e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Active
                </Typography>
              }
            />
          </Box>
        </Paper>
      ))}

      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={addVariant}
        fullWidth
        sx={{
          py: 1.2,
          borderRadius: 2.5,
          textTransform: 'none',
          fontWeight: 700,
          borderStyle: 'dashed',
        }}
      >
        Add Another Variant
      </Button>
    </Box>
  );
}  
