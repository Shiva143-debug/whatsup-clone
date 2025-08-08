import React from 'react';
import moment from 'moment';

const MessageBubble = ({ message, isOwn, showAvatar }) => {
  const formatTime = (timestamp) => {
    return moment(timestamp).format('HH:mm');
  };

  return (
    <div className={`message-bubble-container d-flex mb-3 ${isOwn ? 'justify-content-end' : 'justify-content-start'}`}>
      {!isOwn && (
        <div className="me-2" style={{ width: '30px' }}>
          {/* {showAvatar && (
            <img src={message.sender_avatar || `https://i.pravatar.cc/30?u=${message.sender_username}`} alt={message.sender_username} className="rounded-circle" width="30" height="30"/>
          )} */}
        </div>
      )}
      
      <div className={`message-bubble ${isOwn ? 'own-message' : 'other-message'}`}>
        <div
          className={`message-content p-2 rounded-3 ${
            isOwn 
              ? 'bg-success text-white ms-auto' 
              : 'bg-white border'
          }`}
          style={{  minWidth: '200px', width:"100%", maxWidth: '70vw', wordWrap: 'break-word', whiteSpace: 'pre-wrap'}}
        >
          {!isOwn && showAvatar && (
            <div className="message-sender fw-bold text-success mb-1" style={{ fontSize: '0.8rem' }}>
              {/* {message.sender_username} */}
            </div>
          )}
          
          <div className="message-text">
            {message.message_text}
          </div>
          
          <div className={`message-time text-end mt-1 ${isOwn ? 'text-white-50' : 'text-muted'}`} style={{ fontSize: '0.7rem' }}>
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
      
      {isOwn && (
        <div className="ms-2" style={{ width: '30px' }}>
          {/* Spacer for alignment */}
        </div>
      )}
    </div>
  );
};

export default MessageBubble;