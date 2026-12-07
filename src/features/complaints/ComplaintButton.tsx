import { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { useMutation } from '@tanstack/react-query';

import { createComplaint } from '../../entities/admin/api.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

/** «Пожаловаться»: жалоба уходит администратору, ответ придёт в уведомления */
export function ComplaintButton({ listingId }: { listingId: number | string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const complaint = useMutation({ mutationFn: () => createComplaint(listingId, text.trim()) });

  const close = () => {
    setOpen(false);
    if (complaint.isSuccess) {
      setText('');
    }
  };

  return (
    <>
      <Button size="small" color="inherit" sx={{ mt: 2, color: '#607d8b' }} onClick={() => setOpen(true)}>
        Пожаловаться на объявление
      </Button>
      <Dialog open={open} onClose={close} fullWidth maxWidth="sm">
        <DialogTitle>Жалоба на объявление</DialogTitle>
        <DialogContent>
          {complaint.isSuccess ? (
            <Alert severity="success">
              Жалоба отправлена администратору. Когда её рассмотрят, придёт уведомление.
            </Alert>
          ) : (
            <TextField
              autoFocus
              fullWidth
              multiline
              minRows={3}
              label="Что не так?"
              placeholder="Например: вещь продают за деньги, фото чужие, оскорбления в описании"
              value={text}
              onChange={(event) => setText(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
              sx={{ mt: 1 }}
            />
          )}
          {complaint.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(complaint.error)}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>{complaint.isSuccess ? 'Закрыть' : 'Отмена'}</Button>
          {!complaint.isSuccess && (
            <Button
              variant="contained"
              disabled={!text.trim() || complaint.isPending}
              onClick={() => complaint.mutate()}
            >
              Отправить
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
