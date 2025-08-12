import React from 'react';
import moment from 'moment';

const MessageBubble = ({ message, isOwn, showAvatar, senderData, currentUser, searchQuery, highlightSearchText }) => {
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
      
      <div className={`message-bubble ${isOwn ? 'own-message' : 'other-message'}`}>
        <div className={`message-content p-2 ${isOwn ? 'own-message' : 'other-message'}`} style={{ minWidth: '200px', width:"100%", maxWidth: '70vw', wordWrap: 'break-word', whiteSpace: 'pre-wrap'}}>
          {/* {!isOwn && showAvatar && (
            <div className="message-sender fw-bold text-success mb-1" style={{ fontSize: '0.8rem' }}>
              {senderData?.contact_name || senderData?.username || message.sender_username}
            </div>
          )} */}
          
          <div className="message-text">
            {renderMessageContent(message)}
          </div>
          
          <div className={`message-time text-end mt-1 ${isOwn ? 'text-black-50' : 'text-muted'}`} style={{ fontSize: '0.7rem' }}>
            {formatTime(message.created_at)}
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