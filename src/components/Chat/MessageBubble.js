import React, { useState } from 'react';
import moment from 'moment';
import { Dropdown, Modal, Button, Form, ListGroup } from 'react-bootstrap';

const MessageBubble = ({ 
  message, 
  isOwn, 
  showAvatar, 
  senderData, 
  currentUser, 
  searchQuery, 
  highlightSearchText,
  onEditMessage,
  onDeleteMessage,
  onReplyMessage,
  onForwardMessage,
  contacts = []
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [editText, setEditText] = useState(message.message_text || '');
  const [selectedContacts, setSelectedContacts] = useState([]);
  const formatTime = (timestamp) => {
    return moment(timestamp).format('HH:mm');
  };

  const getFileIcon = (mimeType) => {
    if (!mimeType) return 'fa-file';
    
    if (mimeType.startsWith('image/')) return 'fa-file-image';
    if (mimeType.startsWith('video/')) return 'fa-file-video';
    if (mimeType.startsWith('audio/')) return 'fa-file-audio';
    if (mimeType.includes('pdf')) return 'fa-file-pdf';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'fa-file-word';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'fa-file-excel';
    if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'fa-file-powerpoint';
    if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive')) return 'fa-file-archive';
    if (mimeType.includes('text/')) return 'fa-file-alt';
    
    return 'fa-file';
  };

  const renderProfileImage = () => {
    if (isOwn) {
      // For own messages, use current user data
      const avatarUrl = currentUser?.avatar_url;
      if (avatarUrl) {
        const fullAvatarUrl = avatarUrl.startsWith('/uploads') 
          ? `http://localhost:5001${avatarUrl}`
          : avatarUrl;
        
        return (
          <img 
            src={fullAvatarUrl} 
            alt={currentUser.username} 
            className="rounded-circle" 
            width="32" 
            height="32"
            style={{ objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        );
      }
      
      return (
        <div 
          className="default-profile-image rounded-circle"
          style={{ width: '32px', height: '32px', fontSize: '12px' }}
        >
          <i className="fas fa-user"></i>
        </div>
      );
    } else {
      // For other messages, use sender data
      const avatarUrl = senderData?.avatar_url || message.sender_avatar;
      if (avatarUrl) {
        const fullAvatarUrl = avatarUrl.startsWith('/uploads') 
          ? `http://localhost:5001${avatarUrl}`
          : avatarUrl;
        
        return (
          <img 
            src={fullAvatarUrl} 
            alt={senderData?.username || message.sender_username} 
            className="rounded-circle" 
            width="32" 
            height="32"
            style={{ objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        );
      }
      
      return (
        <div 
          className="default-profile-image rounded-circle"
          style={{ width: '32px', height: '32px', fontSize: '12px' }}
        >
          <i className="fas fa-user"></i>
        </div>
      );
    }
  };

  const renderTextWithEmojis = (text) => {
    // Check if message is only emojis (for larger display)
    const emojiOnlyRegex = /^[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\s]*$/u;
    const isEmojiOnly = emojiOnlyRegex.test(text);
    
    // Apply search highlighting if search query exists
    const hasSearchHighlight = searchQuery && highlightSearchText;
    
    if (isEmojiOnly && text.trim().length <= 6) {
      // Large emoji display for emoji-only messages
      if (hasSearchHighlight) {
        return (
          <span 
            style={{ fontSize: '2.5rem', lineHeight: '1.2' }}
            dangerouslySetInnerHTML={{ __html: highlightSearchText(text, searchQuery) }}
          />
        );
      } else {
        return (
          <span style={{ fontSize: '2.5rem', lineHeight: '1.2' }}>
            {text}
          </span>
        );
      }
    }
    
    // Regular text with emojis
    if (hasSearchHighlight) {
      return (
        <span 
          style={{ fontSize: '1rem', lineHeight: '1.4' }}
          dangerouslySetInnerHTML={{ __html: highlightSearchText(text, searchQuery) }}
        />
      );
    } else {
      return (
        <span style={{ fontSize: '1rem', lineHeight: '1.4' }}>
          {text}
        </span>
      );
    }
  };

  const handleEdit = () => {
    setEditText(message.message_text || '');
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (editText.trim() && onEditMessage) {
      onEditMessage(message.id, editText.trim());
      setShowEditModal(false);
    }
  };

  const handleDelete = () => {
    if (onDeleteMessage && window.confirm('Are you sure you want to delete this message?')) {
      onDeleteMessage(message.id);
    }
  };

  const handleReply = () => {
    if (onReplyMessage) {
      onReplyMessage(message);
    }
  };

  const handleForward = () => {
    setSelectedContacts([]);
    setShowForwardModal(true);
  };

  const handleSendForward = () => {
    if (selectedContacts.length > 0 && onForwardMessage) {
      onForwardMessage(message.id, selectedContacts);
      setShowForwardModal(false);
      setSelectedContacts([]);
    }
  };

  const toggleContactSelection = (contactId) => {
    setSelectedContacts(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  const renderReplyPreview = () => {
    if (!message.reply_to_message_id) return null;

    const handleReplyClick = () => {
      // Scroll to original message if possible
      const originalMessageElement = document.querySelector(`[data-message-id="${message.reply_to_message_id}"]`);
      if (originalMessageElement) {
        originalMessageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        originalMessageElement.classList.add('message-highlight');
        setTimeout(() => {
          originalMessageElement.classList.remove('message-highlight');
        }, 2000);
      }
    };

    return (
      <div 
        className="reply-preview mb-2 p-2 rounded-top" 
        onClick={handleReplyClick}
        style={{ 
          backgroundColor: isOwn ? 'rgba(0, 123, 255, 0.1)' : 'rgba(108, 117, 125, 0.1)',
          borderLeft: `4px solid ${isOwn ? '#007bff' : '#6c757d'}`,
          marginLeft: '4px',
          marginRight: '4px'
        }}
      >
        <div className="d-flex align-items-center mb-1">
          <i className={`fas fa-reply me-2 ${isOwn ? 'text-primary' : 'text-secondary'}`}></i>
          <small className={`fw-bold ${isOwn ? 'text-primary' : 'text-secondary'}`}>
            {message.reply_to_sender_name}
          </small>
        </div>
        <div 
          className="text-muted small"
          style={{ 
            fontSize: '0.8rem',
            lineHeight: '1.3',
            maxHeight: '40px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}
        >
          {message.reply_to_text}
        </div>
      </div>
    );
  };

  const renderForwardedLabel = () => {
    if (!message.is_forwarded) return null;

    return (
      <div className="forwarded-label d-flex align-items-center mb-2 text-muted">
        <i className="fas fa-share text-info me-2"></i>
        <small>Forwarded</small>
      </div>
    );
  };

  const renderMessageContent = (message) => {
    const messageType = message.message_type || 'text';
    
    switch (messageType) {
      case 'image':
        return (
          <div className="file-message">
            <div className="d-flex align-items-center mb-2">
              <i className="fas fa-image text-primary me-2"></i>
              <span className="fw-bold">Image</span>
            </div>
            {(message.file_data?.url || message.file_data?.base64Data) ? (
              <img 
                src={message.file_data?.url || message.file_data?.base64Data} 
                alt={message.file_data?.fileName || 'Image'} 
                className="img-fluid rounded cursor-pointer"
                style={{ maxWidth: '300px', maxHeight: '200px', objectFit: 'cover' }}
                onClick={() => {
                  const imageUrl = message.file_data?.url || message.file_data?.base64Data;
                  window.open(imageUrl, '_blank');
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
            ) : null}
            <div className="text-muted d-none">
              📷 {message.file_data?.fileName || message.message_text}
            </div>
          </div>
        );
        
      case 'video':
        return (
          <div className="file-message">
            <div className="d-flex align-items-center mb-2">
              <i className="fas fa-video text-danger me-2"></i>
              <span className="fw-bold">Video</span>
            </div>
            {(message.file_data?.url || message.file_data?.base64Data) ? (
              <video 
                controls 
                className="rounded"
                style={{ maxWidth: '300px', maxHeight: '200px' }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              >
                <source 
                  src={message.file_data?.url || message.file_data?.base64Data} 
                  type={message.file_data?.mimeType} 
                />
                Your browser does not support the video tag.
              </video>
            ) : null}
            <div className="text-muted d-none">
              🎥 {message.file_data?.fileName || message.message_text}
            </div>
          </div>
        );
        
      case 'file':
        return (
          <div className="file-message">
            <div className="d-flex align-items-center p-2 bg-light rounded">
              <i className={`fas ${getFileIcon(message.file_data?.mimeType)} text-secondary me-2`}></i>
              <div className="flex-grow-1">
                <div className="fw-bold">{message.file_data?.fileName || 'File'}</div>
                {message.file_data?.fileSize && (
                  <small className="text-muted">
                    {(message.file_data.fileSize / (1024 * 1024)).toFixed(2)} MB
                  </small>
                )}
              </div>
              {(message.file_data?.url || message.file_data?.base64Data) && (
                <button 
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    const fileUrl = message.file_data?.url || message.file_data?.base64Data;
                    const link = document.createElement('a');
                    link.href = fileUrl;
                    link.download = message.file_data?.fileName || 'file';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                >
                  <i className="fas fa-download"></i>
                </button>
              )}
            </div>
          </div>
        );
        
      default:
        // Regular text message (may contain emojis)
        return (
          <div style={{ fontSize: '1rem', lineHeight: '1.4', wordBreak: 'break-word' }}>
            {renderTextWithEmojis(message.message_text)}
          </div>
        );
    }
  };

  return (
    <div 
      id={`message-${message.id}`}
      className={`message-bubble-container d-flex mb-3 ${isOwn ? 'justify-content-end' : 'justify-content-start'}`}
    >
      {/* Profile Image for other users (left side) */}
      {!isOwn && (
        <div className="me-1 d-flex flex-column align-items-center" >
          {showAvatar ? (
            <div className="mb-1">
              {/* {renderProfileImage()} */}
              <div 
                className="default-profile-image rounded-circle d-none"
                style={{ width: '32px', height: '32px', fontSize: '12px' }}
              >
                <i className="fas fa-user"></i>
              </div>
            </div>
          ) : (
            <div style={{ width: '32px', height: '32px' }}></div>
          )}
        </div>
      )}
      
      <div 
        className={`message-bubble ${isOwn ? 'own-message' : 'other-message'} ${message.reply_to_message_id ? 'has-reply' : ''} position-relative`}
        data-message-id={message.id}
      >
        {/* Message Actions Dropdown */}
        <Dropdown className="message-actions position-absolute" style={{  right: '5px' , zIndex: 10 }}>
          <Dropdown.Toggle 
            variant="link" 
            size="sm" 
            className="p-0 border-0 text-muted opacity-50"
            style={{ fontSize: '12px' }}
          >
            {/* <i className="fas fa-ellipsis-v"></i> */}
          </Dropdown.Toggle>

          <Dropdown.Menu>
            <Dropdown.Item onClick={handleReply}>
              <i className="fas fa-reply me-2"></i>Reply
            </Dropdown.Item>
            <Dropdown.Item onClick={handleForward}>
              <i className="fas fa-share me-2"></i>Forward
            </Dropdown.Item>
            {isOwn && (
              <>
                <Dropdown.Divider />
                <Dropdown.Item onClick={handleEdit}>
                  <i className="fas fa-edit me-2"></i>Edit
                </Dropdown.Item>
                <Dropdown.Item onClick={handleDelete} className="text-danger">
                  <i className="fas fa-trash me-2"></i>Delete
                </Dropdown.Item>
              </>
            )}
          </Dropdown.Menu>
        </Dropdown>

        <div className={`message-content p-2 ${isOwn ? 'own-message' : 'other-message'}`} style={{ minWidth: '200px', width:"100%", maxWidth: '70vw', wordWrap: 'break-word', whiteSpace: 'pre-wrap'}}>
          {/* Forwarded Label */}
          {renderForwardedLabel()}
          
          {/* Reply Preview */}
          {renderReplyPreview()}
          
          <div className="message-text">
            {renderMessageContent(message)}
          </div>
          
          <div className={`message-time text-end mt-1 ${isOwn ? 'text-black-50' : 'text-muted'}`} style={{ fontSize: '0.7rem' }}>
            {formatTime(message.created_at)}
            {message.is_edited && (
              <span className="ms-1 text-muted">
                <i className="fas fa-pencil-alt" title="Edited"></i>
              </span>
            )}
            {isOwn && (
              <span className="ms-1">
                {message.is_read ? (
                  <i className="fas fa-check-double text-info"></i>
                ) : (
                  <i className="fas fa-check"></i>
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Edit Message Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Edit Message</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group>
            <Form.Control
              as="textarea"
              rows={3}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              placeholder="Edit your message..."
              autoFocus
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSaveEdit}
            disabled={!editText.trim()}
          >
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Forward Message Modal */}
      <Modal show={showForwardModal} onHide={() => setShowForwardModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Forward Message</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-3">
            <strong>Select contacts to forward to:</strong>
          </div>
          <ListGroup style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {contacts.map((contact) => (
              <ListGroup.Item
                key={contact.id}
                action
                onClick={() => toggleContactSelection(contact.id)}
                className={selectedContacts.includes(contact.id) ? 'active' : ''}
              >
                <div className="d-flex align-items-center">
                  <div className="me-3">
                    {contact.avatar_url ? (
                      <img 
                        src={contact.avatar_url.startsWith('/uploads') 
                          ? `http://localhost:5001${contact.avatar_url}`
                          : contact.avatar_url
                        } 
                        alt={contact.username} 
                        className="rounded-circle" 
                        width="40" 
                        height="40"
                        style={{ objectFit: 'cover' }}
                      />
                    ) : (
                      <div 
                        className="default-profile-image rounded-circle"
                        style={{ width: '40px', height: '40px', fontSize: '16px' }}
                      >
                        <i className="fas fa-user"></i>
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="fw-bold">{contact.contact_name || contact.username}</div>
                    <small className="text-muted">{contact.phone_number}</small>
                  </div>
                  {selectedContacts.includes(contact.id) && (
                    <i className="fas fa-check text-success ms-auto"></i>
                  )}
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
          {contacts.length === 0 && (
            <div className="text-center text-muted py-3">
              <i className="fas fa-address-book fa-2x mb-2"></i>
              <p>No contacts available</p>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowForwardModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSendForward}
            disabled={selectedContacts.length === 0}
          >
            Forward to {selectedContacts.length} contact{selectedContacts.length !== 1 ? 's' : ''}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Profile Image for own messages (right side) - only on mobile */}
      {isOwn && (
        <div className="ms-1 d-flex flex-column align-items-center d-md-none" >
          {/* {showAvatar ? (
            <div className="mb-1">
              {renderProfileImage()}
              <div 
                className="default-profile-image rounded-circle d-none"
                style={{ width: '32px', height: '32px', fontSize: '12px' }}
              >
                <i className="fas fa-user"></i>
              </div>
            </div>
          ) : (
            <div style={{ width: '32px', height: '32px' }}></div>
          )} */}
        </div>
      )}
    </div>
  );
};

export default MessageBubble;