import React, { useState, useRef } from 'react';
import { Form, Button, Dropdown, Modal } from 'react-bootstrap';
import EmojiPicker from 'emoji-picker-react';

const ChatInput = ({ 
  newMessage, 
  setNewMessage, 
  onSendMessage, 
  onInputChange, 
  onKeyPress, 
  onSendFile,
  loading = false,
  replyingTo = null,
  onCancelReply = null,
  onSendReply = null
}) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showFileModal, setShowFileModal] = useState(false);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const handleEmojiClick = (emojiObject) => {
    const emoji = emojiObject.emoji;
    const newValue = newMessage + emoji;
    setNewMessage(newValue);
    
    // Trigger the parent's input change handler
    const syntheticEvent = {
      target: { value: newValue }
    };
    onInputChange(syntheticEvent);
  };

  const handleFileSelect = (type) => {
    setShowFileModal(false);
    
    switch (type) {
      case 'image':
        imageInputRef.current?.click();
        break;
      case 'video':
        videoInputRef.current?.click();
        break;
      case 'file':
        fileInputRef.current?.click();
        break;
      default:
        break;
    }
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const handleFileChange = async (event, type) => {
    const file = event.target.files[0];
    if (file) {
      try {
        // Check file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
          alert('File size must be less than 10MB');
          return;
        }

        // Convert file to base64
        const base64Data = await convertToBase64(file);
        
        // Create file message object with base64 data
        const fileMessage = {
          type: 'file',
          fileType: type,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          base64Data: base64Data,
          file: file // Keep original file for preview
        };

        // Call parent's file handler if provided
        if (onSendFile) {
          await onSendFile(fileMessage);
        } else {
          // Fallback: show file name in message input
          const displayMessage = getFileDisplayMessage(file, type);
          setNewMessage(displayMessage);
          
          const syntheticEvent = {
            target: { value: displayMessage }
          };
          onInputChange(syntheticEvent);
        }
        
        // Clear the file input
        event.target.value = '';
      } catch (error) {
        console.error('File handling error:', error);
        alert('Failed to process file. Please try again.');
      }
    }
  };

  const getFileDisplayMessage = (file, type) => {
    const icons = {
      image: '🖼️',
      video: '🎥',
      file: '📎'
    };
    
    const icon = icons[type] || '📎';
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    return `${icon} ${file.name} (${sizeInMB} MB)`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (replyingTo && onSendReply) {
      onSendReply(newMessage);
    } else {
      onSendMessage(e);
    }
  };

  return (
    <>
      {/* Reply Preview */}
      {replyingTo && (
        <div className="reply-preview-container bg-light border-top p-2 mb-2">
          <div className="d-flex align-items-start justify-content-between">
            <div className="flex-grow-1">
              <div className="d-flex align-items-center mb-1">
                <i className="fas fa-reply text-primary me-2"></i>
                <small className="text-muted fw-bold">
                  Replying to {replyingTo.sender_username}
                </small>
              </div>
              <div className="text-muted small" style={{ maxHeight: '40px', overflow: 'hidden' }}>
                {replyingTo.message_text}
              </div>
            </div>
            <Button
              variant="link"
              size="sm"
              onClick={onCancelReply}
              className="p-1 text-muted"
              title="Cancel reply"
            >
              <i className="fas fa-times"></i>
            </Button>
          </div>
        </div>
      )}

      <Form onSubmit={handleSubmit}>
        <div className="d-flex align-items-end gap-2">
          {/* Emoji Button */}
          <div className="position-relative">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px' }}
              title="Add emoji"
            >
              <i className="fas fa-smile"></i>
            </Button>
            
            {/* Emoji Picker */}
            {showEmojiPicker && (
              <div 
                className="position-absolute bottom-100 start-0 mb-2"
                style={{ zIndex: 1050 }}
              >
                <div className="bg-white border rounded shadow-lg">
                  <EmojiPicker
                    onEmojiClick={handleEmojiClick}
                    width={300}
                    height={400}
                    searchDisabled={false}
                    skinTonesDisabled={false}
                    previewConfig={{
                      showPreview: false
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* File Upload Button */}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => setShowFileModal(true)}
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '40px', height: '40px' }}
            title="Attach file"
          >
            <i className="fas fa-paperclip"></i>
          </Button>

          {/* Message Input */}
          <Form.Control
            as="textarea"
            rows={1}
            value={newMessage}
            onChange={onInputChange}
            onKeyPress={onKeyPress}
            placeholder="Type a message..."
            className="flex-grow-1 resize-none"
            style={{ maxHeight: '100px' }}
            disabled={loading}
          />

          {/* Send Button */}
          <Button
            type="submit"
            variant="success"
            disabled={!newMessage.trim() || loading}
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '40px', height: '40px' }}
            title="Send message"
          >
            <i className="fas fa-paper-plane"></i>
          </Button>
        </div>
      </Form>

      {/* File Upload Modal */}
      <Modal show={showFileModal} onHide={() => setShowFileModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-paperclip me-2 text-success"></i>
            Attach File
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="d-grid gap-2">
            <Button
              variant="outline-primary"
              onClick={() => handleFileSelect('image')}
              className="d-flex align-items-center justify-content-start p-3"
            >
              <i className="fas fa-image me-3 text-primary"></i>
              <div>
                <div className="fw-bold">Photos</div>
                <small className="text-muted">Share images (JPG, PNG, GIF)</small>
              </div>
            </Button>
            
            <Button
              variant="outline-danger"
              onClick={() => handleFileSelect('video')}
              className="d-flex align-items-center justify-content-start p-3"
            >
              <i className="fas fa-video me-3 text-danger"></i>
              <div>
                <div className="fw-bold">Videos</div>
                <small className="text-muted">Share videos (MP4, AVI, MOV)</small>
              </div>
            </Button>
            
            <Button
              variant="outline-secondary"
              onClick={() => handleFileSelect('file')}
              className="d-flex align-items-center justify-content-start p-3"
            >
              <i className="fas fa-file me-3 text-secondary"></i>
              <div>
                <div className="fw-bold">Documents</div>
                <small className="text-muted">Share any file type</small>
              </div>
            </Button>
          </div>
        </Modal.Body>
      </Modal>

      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileChange(e, 'image')}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileChange(e, 'video')}
      />
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={(e) => handleFileChange(e, 'file')}
      />

      {/* Click outside to close emoji picker */}
      {showEmojiPicker && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100"
          style={{ zIndex: 1040 }}
          onClick={() => setShowEmojiPicker(false)}
        />
      )}
    </>
  );
};

export default ChatInput;