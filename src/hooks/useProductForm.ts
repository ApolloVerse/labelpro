import { useState } from 'react';
import type { Product, Observation } from '../types';

export function useProductForm(initial?: Partial<Product>) {
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    speed: '',
    repetition: '',
    chagrim: '',
    paperType: '',
    perimeter: '',
    cut: '',
    observations: [],
    image: '',
    ...initial,
  });
  const [newObservation, setNewObservation] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const upperValue = value.toUpperCase();
    
    setFormData(prev => {
      const newData = { ...prev, [name]: upperValue };
      
      if (name === 'perimeter') {
        const perim = parseFloat(upperValue.replace(',', '.'));
        if (!isNaN(perim)) {
          if (perim > 730) {
            newData.nominalSpeed = '250';
          } else if (perim < 700) {
            newData.nominalSpeed = '170';
          }
        }
      }

      if (name === 'speed') {
        const currentSpeedVal = parseFloat(upperValue.replace(',', '.'));
        const currentMaxSpeedVal = parseFloat((prev.maxSpeed || '0').replace(',', '.'));
        
        if (!isNaN(currentSpeedVal)) {
          if (isNaN(currentMaxSpeedVal) || currentSpeedVal > currentMaxSpeedVal) {
            newData.maxSpeed = upperValue;
          }
        }
      }

      if (name === 'paperType') {
        if (upperValue === 'METALIZADO') {
          newData.alignment = 'FECHADO';
        } else if (upperValue === 'COUCHÊ') {
          newData.alignment = 'ABERTO';
        }
      }
      
      return newData;
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const { compressImage } = await import('../lib/imageUtils');
        const compressedBase64 = await compressImage(file);
        setFormData(prev => ({ ...prev, image: compressedBase64 }));
      } catch (error) {
        console.error('Error compressing image:', error);
        alert('Erro ao processar imagem. Tente novamente.');
      }
    }
  };

  const handleRemoveImage = () => {
    setFormData(prev => ({ ...prev, image: '' }));
  };

  const handleAddObservation = () => {
    if (newObservation.trim()) {
      const now = Date.now();
      const obs: Observation = {
        id: crypto.randomUUID(),
        text: newObservation.trim().toUpperCase(),
        timestamp: now,
        date: new Date(now).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setFormData(prev => ({
        ...prev,
        observations: [...(prev.observations || []), obs],
      }));
      setNewObservation('');
    }
  };

  const handleRemoveObservation = (id: string) => {
    setFormData(prev => ({
      ...prev,
      observations: (prev.observations || []).filter(o => o.id !== id),
    }));
  };

  return {
    formData,
    setFormData,
    newObservation,
    setNewObservation,
    handleChange,
    handleImageChange,
    handleRemoveImage,
    handleAddObservation,
    handleRemoveObservation,
  };
}
