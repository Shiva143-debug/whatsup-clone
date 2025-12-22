import React, { useState, useEffect, useRef } from 'react';
import { Card, Form, Button, Spinner, Alert } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { messagesAPI, contactsAPI } from '../../services/api';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import VideoCall from '../Call/VideoCall';
import RealPhoneCall from '../Call/RealPhoneCall';
import moment from 'moment';

const ChatWindow = ({ selectedUser, onBackToChats }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [callType, setCallType] = useState('video');
  const [showRealPhoneCall, setShowRealPhoneCall] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(-1);
  const [contacts, setContacts] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  
  const messagesEndRef = useRef(null);
  const { user: currentUser } = useAuth();
  const wallpaper = currentUser?.chat_wallpaper_url
    ? (currentUser.chat_wallpaper_url.startsWith('/uploads')
        ? `http://localhost:5001${currentUser.chat_wallpaper_url}`
        : currentUser.chat_wallpaper_url)
    : null;
  const { socket, sendMessage, startTyping, stopTyping, markMessagesAsRead, typingUsers, onlineUsers } = useSocket();

  // Load messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      loadMessages();
      // Mark messages as read when opening chat
      markMessagesAsRead(selectedUser.id);
      // Cache last message for sidebar fallback
      if (messages && messages.length > 0) {
        const last = messages[messages.length - 1];
        window.dispatchEvent(new CustomEvent('cacheLastMessage', {
          detail: {
            otherUserId: selectedUser.id,
            last_message: last.message_text,
            last_message_type: last.message_type,
            last_message_time: last.created_at,
            last_message_sender_id: last.sender_id
          }
        }));
      }
    }
  }, [selectedUser, markMessagesAsRead]);

  // React to external clear-chat event
  useEffect(() => {
    const handler = (e) => {
      if (selectedUser && e.detail?.otherUserId === selectedUser.id) {
        setMessages([]);
      }
    };
    window.addEventListener('chatCleared', handler);
    return () => window.removeEventListener('chatCleared', handler);
  }, [selectedUser]);

  // Load contacts for forwarding
  useEffect(() => {
    const loadContacts = async () => {
      try {
        const response = await contactsAPI.getContacts();
        setContacts(response.data.contacts);
      } catch (error) {
        console.error('Error loading contacts:', error);
      }
    };

    loadContacts();
  }, []);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      if (
        (message.sender_id === selectedUser?.id && message.receiver_id === currentUser?.id) ||
        (message.sender_id === currentUser?.id && message.receiver_id === selectedUser?.id)
      ) {
        // Check if message already exists to prevent duplicates
        setMessages(prev => {
          const exists = prev.some(msg => 
            msg.id === message.id || 
            (msg.isTemp && msg.message_text === message.message_text && msg.sender_id === message.sender_id)
          );
          
          if (exists) {
            // Replace temp message with real message
            return prev.map(msg => 
              (msg.isTemp && msg.message_text === message.message_text && msg.sender_id === message.sender_id) 
                ? message 
                : msg
            );
          }
          
          return [...prev, message];
        });
        
        // Mark as read if it's from the selected user
        if (message.sender_id === selectedUser?.id) {
          markMessagesAsRead(selectedUser.id);
        }
      }
    };

    const handleMessageSent = (message) => {
      // This event is for the sender's confirmation, but we already have temp message
      // Just replace temp with real message
      if (message.receiver_id === selectedUser?.id) {
        setMessages(prev => prev.map(msg => 
          (msg.isTemp && msg.sender_id === message.sender_id && msg.message_text === message.message_text) 
            ? message 
            : msg
        ));
      }
    };

    const handleMessageEdited = (editedMessage) => {
      setMessages(prev => prev.map(msg => 
        msg.id === editedMessage.id ? editedMessage : msg
      ));
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    };

    const handleMessagesForwarded = ({ messages: forwardedMessages }) => {
      // Show success notification
      console.log(`Message forwarded to ${forwardedMessages.length} contacts`);
    };

    socket.on('new_message', handleNewMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('message_edited', handleMessageEdited);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('messages_forwarded', handleMessagesForwarded);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('message_sent', handleMessageSent);
      socket.off('message_edited', handleMessageEdited);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('messages_forwarded', handleMessagesForwarded);
    };
  }, [socket, selectedUser, currentUser, markMessagesAsRead]);

  // Auto scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Keyboard shortcuts for search
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+F or Cmd+F to open search
      if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
        event.preventDefault();
        setShowSearch(true);
      }
      
      // Escape to close search
      if (event.key === 'Escape' && showSearch) {
        toggleSearch();
      }
      
      // Enter to navigate search results
      if (event.key === 'Enter' && showSearch && searchResults.length > 0) {
        event.preventDefault();
        navigateSearchResults(event.shiftKey ? 'prev' : 'next');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showSearch, searchResults.length]);

  const loadMessages = async () => {
    if (!selectedUser) return;

    try {
      setLoading(true);
      setError(null);
      const response = await messagesAPI.getMessages(selectedUser.id);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error loading messages:', error);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !selectedUser) return;

    const messageText = newMessage.trim();
    const tempMessage = {
      id: `temp-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedUser.id,
      message_text: messageText,
      message_type: 'text',
      created_at: new Date().toISOString(),
      sender_username: currentUser.username,
      sender_avatar: currentUser.avatar_url,
      isTemp: true
    };

    // Immediately add message to local state
    setMessages(prev => [...prev, tempMessage]);
    setNewMessage('');
    
    // Stop typing indicator
    if (isTyping) {
      stopTyping(selectedUser.id);
      setIsTyping(false);
    }

    try {
      // Send via socket for real-time delivery
      sendMessage(selectedUser.id, messageText);
      
      // Mark temp message as sent (remove temp flag after a short delay)
      setTimeout(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === tempMessage.id ? { ...msg, isTemp: false, id: `sent-${Date.now()}` } : msg
        ));
      }, 100);
      
    } catch (error) {
      console.error('Failed to send message:', error);
      // Remove temp message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id));
      // Restore message text
      setNewMessage(messageText);
    }
  };

  const handleSendFile = async (fileMessage) => {
    if (!selectedUser) return;

    try {
      // Create a temporary file message for immediate display
      const tempMessage = {
        id: `temp-${Date.now()}`,
        sender_id: currentUser.id,
        receiver_id: selectedUser.id,
        message_text: fileMessage.fileName,
        message_type: fileMessage.fileType,
        file_data: {
          fileName: fileMessage.fileName,
          fileSize: fileMessage.fileSize,
          mimeType: fileMessage.mimeType,
          base64Data: fileMessage.base64Data
        },
        created_at: new Date().toISOString(),
        sender_username: currentUser.username,
        sender_avatar: currentUser.avatar_url,
        isTemp: true
      };

      // Immediately add to local state
      setMessages(prev => [...prev, tempMessage]);

      // Create file URL for preview (from original file)
      if (fileMessage.file) {
        const fileUrl = URL.createObjectURL(fileMessage.file);
        
        // Update temp message with file URL for immediate preview
        setMessages(prev => prev.map(msg => 
          msg.id === tempMessage.id ? {
            ...msg,
            file_data: {
              ...msg.file_data,
              url: fileUrl
            }
          } : msg
        ));
      }

      // Send file message via socket with base64 data
      const fileMessageData = {
        type: 'file',
        fileName: fileMessage.fileName,
        fileSize: fileMessage.fileSize,
        mimeType: fileMessage.mimeType,
        fileType: fileMessage.fileType,
        base64Data: fileMessage.base64Data
      };

      // Send via socket for real-time delivery
      sendMessage(selectedUser.id, `[${fileMessage.fileType.toUpperCase()}] ${fileMessage.fileName}`, fileMessageData);
      
      // Mark as sent after short delay
      setTimeout(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === tempMessage.id ? { ...msg, isTemp: false, id: `file-${Date.now()}` } : msg
        ));
      }, 100);

    } catch (error) {
      console.error('Failed to send file:', error);
      alert('Failed to send file. Please try again.');
    }
  };

  const startVideoCall = () => {
    setCallType('video');
    setShowVideoCall(true);
  };

  const startAudioCall = () => {
    setCallType('audio');
    setShowVideoCall(true);
  };

  const startRealPhoneCall = () => {
    setShowRealPhoneCall(true);
  };

  const toggleSearch = () => {
    setShowSearch(!showSearch);
    if (showSearch) {
      // Clear search when closing
      setSearchQuery('');
      setSearchResults([]);
      setCurrentSearchIndex(-1);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      setCurrentSearchIndex(-1);
      return;
    }

    // Search through messages
    const results = [];
    messages.forEach((message, index) => {
      if (message.message_text.toLowerCase().includes(query.toLowerCase())) {
        results.push({
          messageIndex: index,
          messageId: message.id,
          text: message.message_text,
          sender: message.sender_username,
          timestamp: message.created_at
        });
      }
    });

    setSearchResults(results);
    setCurrentSearchIndex(results.length > 0 ? 0 : -1);
    
    // Scroll to first result
    if (results.length > 0) {
      scrollToMessage(results[0].messageId);
    }
  };

  const navigateSearchResults = (direction) => {
    if (searchResults.length === 0) return;

    let newIndex;
    if (direction === 'next') {
      newIndex = currentSearchIndex < searchResults.length - 1 ? currentSearchIndex + 1 : 0;
    } else {
      newIndex = currentSearchIndex > 0 ? currentSearchIndex - 1 : searchResults.length - 1;
    }

    setCurrentSearchIndex(newIndex);
    scrollToMessage(searchResults[newIndex].messageId);
  };

  const scrollToMessage = (messageId) => {
    const messageElement = document.getElementById(`message-${messageId}`);
    if (messageElement) {
      messageElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      });
      
      // Add highlight effect
      messageElement.classList.add('message-highlight');
      setTimeout(() => {
        messageElement.classList.remove('message-highlight');
      }, 2000);
    }
  };

  // Message action handlers
  const handleEditMessage = (messageId, newText) => {
    if (socket) {
      socket.emit('edit_message', { messageId, newText });
    }
  };

  const handleDeleteMessage = (messageId) => {
    if (socket) {
      socket.emit('delete_message', { messageId });
    }
  };

  const handleReplyMessage = (message) => {
    setReplyingTo(message);
    // Focus on input (will be handled by ChatInput component)
  };

  const handleForwardMessage = (messageId, receiverIds) => {
    if (socket) {
      socket.emit('forward_message', { messageId, receiverIds });
    }
  };

  const handleSendReply = async (messageText, fileData = null) => {
    if (!replyingTo || !selectedUser || !messageText.trim()) return;

    const messageTextTrimmed = messageText.trim();
    
    // Create temporary reply message for immediate display
    const tempReplyMessage = {
      id: `temp-reply-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedUser.id,
      message_text: messageTextTrimmed,
      message_type: fileData ? fileData.fileType : 'text',
      reply_to_message_id: replyingTo.id,
      reply_to_text: replyingTo.message_text,
      reply_to_sender_name: replyingTo.sender_username,
      created_at: new Date().toISOString(),
      sender_username: currentUser.username,
      sender_avatar: currentUser.avatar_url,
      isTemp: true
    };

    // Add temp message to local state
    setMessages(prev => [...prev, tempReplyMessage]);

    try {
      if (socket) {
        socket.emit('reply_message', {
          receiverId: selectedUser.id,
          messageText: messageTextTrimmed,
          replyToMessageId: replyingTo.id,
          fileData
        });
      }
      
      // Clear the reply state and message input
      setReplyingTo(null);
      setNewMessage('');
      
    } catch (error) {
      console.error('Failed to send reply:', error);
      // Remove temp message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempReplyMessage.id));
      // Restore message text and reply state
      setNewMessage(messageTextTrimmed);
    }
  };

  const cancelReply = () => {
    setReplyingTo(null);
  };

  const highlightSearchText = (text, query) => {
    if (!query.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark class="search-highlight">$1</mark>');
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setNewMessage(value);

    if (!selectedUser) return;

    // Handle typing indicator
    if (value.trim() && !isTyping) {
      setIsTyping(true);
      startTyping(selectedUser.id);
    }

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Set new timeout to stop typing
    const timeout = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false);
        stopTyping(selectedUser.id);
      }
    }, 1000);

    setTypingTimeout(timeout);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (replyingTo) {
        // When replying, send as a reply so the quoted preview is attached
        handleSendReply(newMessage);
      } else {
        handleSendMessage(e);
      }
    }
  };

  // Group messages by date
  const groupMessagesByDate = (messages) => {
    const groups = {};
    messages.forEach(message => {
      const date = moment(message.created_at).format('YYYY-MM-DD');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });
    return groups;
  };

  const formatDateHeader = (date) => {
    const today = moment().format('YYYY-MM-DD');
    const yesterday = moment().subtract(1, 'day').format('YYYY-MM-DD');
    
    if (date === today) return 'Today';
    if (date === yesterday) return 'Yesterday';
    return moment(date).format('MMMM D, YYYY');
  };

  if (!selectedUser) {
    return (
      <div className="chat-window h-100 d-flex align-items-center justify-content-center bg-light">
        <div className="text-center">
          <i className="fas fa-comments fa-4x text-muted mb-3"></i>
          <h4 className="text-muted">Select a user to start chatting</h4>
          <p className="text-muted">Choose someone from the sidebar to begin a conversation</p>
        </div>
      </div>
    );
  }

  const isUserOnline = onlineUsers.has(selectedUser.id);
  const isUserTyping = typingUsers.has(selectedUser.id);
  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="chat-window h-100 d-flex flex-column">
      {/* Chat Header */}
      <Card.Header className="chat-header ">
        <div className="d-flex align-items-center">
          {/* Back Button for Mobile */}
          {onBackToChats && (
            <Button
              variant="link"
              className="text-white p-0 me-2 d-md-none"
              onClick={onBackToChats}
              style={{ fontSize: '18px' }}
            >
              <i className="fas fa-arrow-left"></i>
            </Button>
          )}
          
          {selectedUser.avatar_url ? (
            <img 
              src={selectedUser.avatar_url.startsWith('/uploads') 
                ? `http://localhost:5001${selectedUser.avatar_url}`
                : selectedUser.avatar_url
              } 
              alt={selectedUser.username} 
              className="rounded-circle me-3" 
              width="40"
              height="40"
              style={{ objectFit: 'cover' }}
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}
          <div 
            className={`default-profile-image rounded-circle me-3 ${selectedUser.avatar_url ? 'd-none' : ''}`}
            style={{ width: '40px', height: '40px', fontSize: '16px' }}
          >
            <i className="fas fa-user"></i>
          </div>
          <div className="flex-grow-1">
            <h6 className="mb-0 fw-bold">{selectedUser.contact_name || selectedUser.username}</h6>
            <small className="opacity-75">
              {isUserTyping ? (
                <span>
                  <i className="fas fa-circle text-warning me-1" style={{ fontSize: '8px' }}></i>
                  typing...
                </span>
              ) : isUserOnline ? (
                <span>
                  <i className="fas fa-circle text-success me-1" style={{ fontSize: '8px' }}></i>
                  online
                </span>
              ) : (
                `last seen ${moment(selectedUser.last_seen).fromNow()}`
              )}
            </small>
          </div>
          
          {/* Action Buttons */}
          <div className="d-flex gap-2">
            <Button 
              variant="outline-dark" 
              size="sm" 
              onClick={toggleSearch}
              title="Search Messages"
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px' }}
            >
              <i className={`fas ${showSearch ? 'fa-times' : 'fa-search'}`}></i>
            </Button>
            <Button 
              variant="outline-dark" 
              size="sm" 
              onClick={startAudioCall}
              title="Audio Call (App)"
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px' }}
            >
              <i className="fas fa-phone"></i>
            </Button>
            <Button 
              variant="outline-dark" 
              size="sm" 
              onClick={startRealPhoneCall}
              title="Call Real Phone Number"
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px' }}
            >
              <i className="fas fa-mobile-alt"></i>
            </Button>
            <Button 
              variant="outline-dark" 
              size="sm" 
              onClick={startVideoCall}
              title="Video Call"
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px' }}
            >
              <i className="fas fa-video"></i>
            </Button>
          </div>
        </div>
      </Card.Header>

      {/* Search Bar */}
      {showSearch && (
        <div className="search-bar bg-light border-bottom p-3">
          <div className="d-flex align-items-center gap-2">
            <div className="flex-grow-1 position-relative">
              <Form.Control
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pe-5"
                autoFocus
              />
              {searchQuery && (
                <Button
                  variant="link"
                  size="sm"
                  className="position-absolute end-0 top-50 translate-middle-y text-muted"
                  onClick={() => handleSearch('')}
                  style={{ zIndex: 10 }}
                >
                  <i className="fas fa-times"></i>
                </Button>
              )}
            </div>
            
            {searchResults.length > 0 && (
              <>
                <div className="text-muted small">
                  {currentSearchIndex + 1} of {searchResults.length}
                </div>
                <div className="d-flex gap-1">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => navigateSearchResults('prev')}
                    disabled={searchResults.length === 0}
                    className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: '32px', height: '32px' }}
                  >
                    <i className="fas fa-chevron-up"></i>
                  </Button>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => navigateSearchResults('next')}
                    disabled={searchResults.length === 0}
                    className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: '32px', height: '32px' }}
                  >
                    <i className="fas fa-chevron-down"></i>
                  </Button>
                </div>
              </>
            )}
          </div>
          
          {searchQuery && searchResults.length === 0 && (
            <div className="text-muted small mt-2">
              <i className="fas fa-info-circle me-1"></i>
              No messages found for "{searchQuery}"
            </div>
          )}
        </div>
      )}

      {/* Messages Area */}
      <div className="chat-messages flex-grow-1 overflow-auto p-3" style={wallpaper ? { backgroundImage: `url(${wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' } : {}}>
        {loading ? (
          <div className="text-center p-4">
            <Spinner animation="border" variant="success" />
            <p className="mt-2 text-muted">Loading messages...</p>
          </div>
        ) : error ? (
          <Alert variant="danger">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
            <Button variant="outline-danger" size="sm" className="ms-2" onClick={loadMessages}>
              Retry
            </Button>
          </Alert>
        ) : Object.keys(messageGroups).length === 0 ? (
          <div className="text-center p-4">
            <i className="fas fa-comment-dots fa-2x text-muted mb-2"></i>
            <p className="text-muted">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          Object.entries(messageGroups).map(([date, dateMessages]) => (
            <div key={date}>
              {/* Date Header */}
              <div className="text-center my-3">
                <span className="badge bg-light text-dark px-3 py-1">
                  {formatDateHeader(date)}
                </span>
              </div>
              
              {/* Messages for this date */}
              {dateMessages.map((message, index) => (
                <MessageBubble 
                  key={message.id} 
                  message={message} 
                  isOwn={message.sender_id === currentUser?.id}
                  showAvatar={index === 0 || dateMessages[index - 1].sender_id !== message.sender_id}
                  senderData={selectedUser}
                  currentUser={currentUser}
                  searchQuery={searchQuery}
                  highlightSearchText={highlightSearchText}
                  onEditMessage={handleEditMessage}
                  onDeleteMessage={handleDeleteMessage}
                  onReplyMessage={handleReplyMessage}
                  onForwardMessage={handleForwardMessage}
                  contacts={contacts}
                />
              ))}
            </div>
          ))
        )}
        
        {/* Typing indicator */}
        {isUserTyping && (
          <div className="d-flex align-items-center mb-2">
            <img src={selectedUser.avatar_url || `https://i.pravatar.cc/30?u=${selectedUser.email}`} alt={selectedUser.username} className="rounded-circle me-2" width="30" height="30"/>
            <div className="typing-indicator bg-light rounded-pill px-3 py-2">
              <div className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <Card.Footer className="chat-input bg-light">
        <ChatInput
          newMessage={newMessage}
          setNewMessage={setNewMessage}
          onSendMessage={handleSendMessage}
          onInputChange={handleInputChange}
          onKeyPress={handleKeyPress}
          onSendFile={handleSendFile}
          loading={loading}
          replyingTo={replyingTo}
          onCancelReply={cancelReply}
          onSendReply={handleSendReply}
        />
      </Card.Footer>

      {/* Video Call Modal */}
      <VideoCall
        show={showVideoCall}
        onHide={() => setShowVideoCall(false)}
        contactUser={selectedUser}
        callType={callType}
      />

      {/* Real Phone Call Modal */}
      <RealPhoneCall
        show={showRealPhoneCall}
        onHide={() => setShowRealPhoneCall(false)}
        contactUser={selectedUser}
      />
    </div>
  );
};

export default ChatWindow;