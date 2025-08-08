import React, { useState, useRef } from 'react';
import { Form, Button, Dropdown, Modal } from 'react-bootstrap';
import EmojiPicker from 'emoji-picker-react';

const ChatInput = ({ 
  newMessage, 
  setNewMessage, 
  onSendMessage, 
  onInputChange, 
  onKeyPress, 
  loading = false 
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

  const handleFileChange = (event, type) => {
    const file = event.target.files[0];
    if (file) {
      // For now, we'll just show the file name in the message
      // In a real app, you'd upload the file to a server first
      const fileName = file.name;
      const fileMessage = `📎 ${fileName}`;
      
      setNewMessage(fileMessage);
      
      // Trigger the parent's input change handler
      const syntheticEvent = {
        target: { value: fileMessage }
      };
      onInputChange(syntheticEvent);
      
      // Clear the file input
      event.target.value = '';
    }
  };

  return (
    <>
      <Form onSubmit={onSendMessage}>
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