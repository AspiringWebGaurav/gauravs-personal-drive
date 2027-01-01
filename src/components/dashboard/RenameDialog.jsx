'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Edit3, Loader2 } from 'lucide-react'
import { firestoreService } from '@/services/firestoreService'
import { useNotification } from '@/components/providers/NotificationProvider'

export function RenameDialog({
  open,
  onOpenChange,
  item,
  type, // 'file' or 'folder'
  onSuccess
}) {
  const [newName, setNewName] = useState(item?.filename || item?.name || '')
  const [validationError, setValidationError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { showSuccess, showError } = useNotification()

  const handleRename = async () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      const msg = 'Name is required'
      setValidationError(msg)
      showError(msg)
      return
    }
    if (trimmed.length > 255) {
      const msg = 'Name must be 255 characters or fewer'
      setValidationError(msg)
      showError(msg)
      return
    }
    setValidationError('')

    if (trimmed === (item?.filename || item?.name)) {
      onOpenChange(false)
      return
    }

    setIsLoading(true)

    try {
      const field = type === 'file' ? 'filename' : 'name'
      const updateData = { [field]: trimmed }

      if (type === 'file') {
        await firestoreService.updateFile(item.id, updateData)
      } else {
        await firestoreService.updateFolder(item.id, updateData)
      }

      showSuccess(
        `${type === 'file' ? 'File' : 'Folder'} Renamed`,
        `"${item?.filename || item?.name}" has been renamed to "${trimmed}"`
      )
      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      console.error(`Error renaming ${type}:`, error)
      showError(`Failed to rename ${type}. Please try again.`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      handleRename()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card">
        <DialogHeader>
          <DialogTitle>Rename {type === 'file' ? 'File' : 'Folder'}</DialogTitle>
          <DialogDescription>
            Enter a new name for &quot;{item?.filename || item?.name}&quot;
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="new-name">Name</Label>
            <Input
              id="new-name"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                if (validationError) setValidationError('')
              }}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              maxLength={255}
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? 'new-name-error' : undefined}
              className="glass-button"
              autoFocus
              selectOnFocus
            />
            {validationError ? (
              <p id="new-name-error" role="alert" className="text-xs text-red-500">
                {validationError}
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRename}
            disabled={isLoading || !newName.trim()}
            className="glass-button bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Renaming...
              </>
            ) : (
              <>
                <Edit3 className="h-4 w-4 mr-2" />
                Rename
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}