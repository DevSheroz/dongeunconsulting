import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Plus } from 'lucide-react';

interface DynamicColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddColumn: (columnName: string) => void;
}

export const DynamicColumnModal: React.FC<DynamicColumnModalProps> = ({
  isOpen,
  onClose,
  onAddColumn,
}) => {
  const [columnName, setColumnName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!columnName.trim()) {
      alert('Iltimos, ustun nomini kiriting!');
      return;
    }
    onAddColumn(columnName.trim());
    setColumnName('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yangi CRM Ustuni Qo‘shish (Konsultant / Admin)"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Yangi CRM Kanban Ustuni Nomi"
          value={columnName}
          onChange={(e) => setColumnName(e.target.value)}
          placeholder="Masalan: Viza Topshirildi, Qayta Suhbat..."
          required
        />
        <p className="text-[11px] text-slate-500 italic">
          Ushbu ustun darhol CRM Kanban doskasiga qo‘shiladi va barcha foydalanuvchilar uchun real-vaqt rejimida ko‘rinadi.
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button variant="primary" type="submit" icon={<Plus className="w-4 h-4" />}>
            Ustunni Qo‘shish
          </Button>
        </div>
      </form>
    </Modal>
  );
};
