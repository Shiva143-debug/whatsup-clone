import React, { useState, useEffect } from 'react';
import { ListGroup, Form, InputGroup, Badge, Spinner, Alert, Button, Dropdown } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { contactsAPI, messagesAPI, usersAPI, settingsAPI } from '../../services/api';
import AddContact from './AddContact';
import ProfileImageUpload from './ProfileImageUpload';
import ProfileDetailsModal from './ProfileDetailsModal';
import moment from 'moment';

const Sidebar = ({ selectedUser, onUserSelect }) => {
  const [contacts, setContacts] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showProfileImageUpload, setShowProfileImageUpload] = useState(false);
  const [lastMessages, setLastMessages] = useState(new Map()); // fallback cache when conversation data missing
  
  const { user: currentUser, logout, updateUser } = useAuth();
  const { onlineUsers, socket } = useSocket();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch contacts first
        const contactsResponse = await contactsAPI.getContacts();
        const contactsList = contactsResponse.data.contacts || [];
        setContacts(contactsList);
        
        // Don't fetch all users - new users should start with empty contact list
        setAllUsers([]);
        
        // Try to fetch conversations, but don't fail if there are none
        try {
          const conversationsResponse = await messagesAPI.getConversations();
          const conversationsList = conversationsResponse.data.conversations || [];
          setConversations(conversationsList);
        } catch (convError) {
          console.log('No conversations yet:', convError);
          setConversations([]);
        }
        
        setError(null);
      } catch (error) {
        console.error('Error fetching contacts:', error);
        // Don't show error if it's just empty contacts
        if (error.response?.status !== 404) {
          setError('Failed to load contacts');
        }
        setContacts([]);
        setConversations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Refresh conversations when new messages are sent/received
  useEffect(() => {
    if (!socket) return;
    const refresh = async () => {
      try {
        const conversationsResponse = await messagesAPI.getConversations();
        setConversations(conversationsResponse.data.conversations || []);
      } catch (e) {
        console.warn('Failed to refresh conversations:', e?.message || e);
      }
    };

    socket.on('message_sent', refresh);
    socket.on('new_message', refresh);
    socket.on('message_edited', refresh);
    socket.on('message_deleted', refresh);

    return () => {
      socket.off('message_sent', refresh);
      socket.off('new_message', refresh);
      socket.off('message_edited', refresh);
      socket.off('message_deleted', refresh);
    };
  }, [socket]);

  // Also refresh when user selection changes (ensures sidebar shows latest)
  useEffect(() => {
    const refreshConversations = async () => {
      try {
        const conversationsResponse = await messagesAPI.getConversations();
        setConversations(conversationsResponse.data.conversations || []);
      } catch (e) {
        // ignore
      }
    };
    refreshConversations();
  }, [selectedUser]);

  // Merge conversations with contacts data (fallback to cached lastMessages if server data missing)
  const conversationsWithContacts = conversations.map(conv => {
    const contact = contacts.find(c => c.id === conv.other_user_id) || {
      id: conv.other_user_id,
      username: conv.username,
      phone_number: conv.phone_number,
      avatar_url: conv.avatar_url,
      is_online: conv.is_online,
      last_seen: conv.last_seen
    };

    // Compose final contact with conversation info
    const merged = {
      ...contact,
      last_message: conv.last_message,
      last_message_type: conv.last_message_type,
      last_message_time: conv.last_message_time,
      last_message_sender_id: conv.last_message_sender_id,
      is_forwarded: conv.is_forwarded,
      reply_to_message_id: conv.reply_to_message_id
    };

    // Fallback: if server did not return last_message, try local cache
    if (!merged.last_message && lastMessages.has(contact.id)) {
      const cached = lastMessages.get(contact.id);
      merged.last_message = cached.last_message;
      merged.last_message_type = cached.last_message_type || 'text';
      merged.last_message_time = cached.last_message_time || null;
      merged.last_message_sender_id = cached.last_message_sender_id || null;
    }

    return merged;
  });

  // Add contacts that don't have conversations yet
  const contactsWithoutConversations = contacts.filter(contact => 
    !conversations.some(conv => conv.other_user_id === contact.id)
  );

  // Listen for last message cache updates
  useEffect(() => {
    const handler = (e) => {
      const d = e.detail;
      if (!d?.otherUserId) return;
      setLastMessages(prev => {
        const next = new Map(prev);
        next.set(d.otherUserId, {
          last_message: d.last_message,
          last_message_type: d.last_message_type,
          last_message_time: d.last_message_time,
          last_message_sender_id: d.last_message_sender_id
        });
        return next;
      });
    };
    window.addEventListener('cacheLastMessage', handler);
    return () => window.removeEventListener('cacheLastMessage', handler);
  }, []);

  const allContacts = [...conversationsWithContacts, ...contactsWithoutConversations];

  const filteredContacts = allContacts.filter(contact =>
    contact.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (contact.contact_name && contact.contact_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (contact.phone_number && contact.phone_number.includes(searchTerm))
  );

  console.log("filteredContacts",filteredContacts)

  const handleContactAdded = (newContact) => {
    setContacts(prev => [newContact, ...prev]);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return 'Never';
    return moment(lastSeen).fromNow();
  };

  const formatLastMessage = (contact) => {
    if (!contact.last_message) return '';
    
    let prefix = '';
    
    // Add prefix for forwarded messages
    if (contact.is_forwarded) {
      prefix = '📤 ';
    }
    
    // Add prefix for replies
    if (contact.reply_to_message_id) {
      prefix = '↩️ ';
    }
    
    // Add prefix for different message types
    switch (contact.last_message_type) {
      case 'image':
        return `${prefix}📷 Photo`;
      case 'video':
        return `${prefix}🎥 Video`;
      case 'file':
        return `${prefix}📎 File`;
      default:
        return `${prefix}${contact.last_message}`;
    }
  };

  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    const messageTime = moment(timestamp);
    const now = moment();
    
    if (messageTime.isSame(now, 'day')) {
      return messageTime.format('HH:mm');
    } else if (messageTime.isSame(now.subtract(1, 'day'), 'day')) {
      return 'Yesterday';
    } else if (messageTime.isAfter(now.subtract(7, 'days'))) {
      return messageTime.format('ddd');
    } else {
      return messageTime.format('DD/MM/YY');
    }
  };

  const handleImageUpdate = (updatedUser) => {
    // Sync user across app
    updateUser(updatedUser);
  };

  const handleWallpaperChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('wallpaper', file);
      const res = await settingsAPI.setWallpaper(formData);
      if (res.data?.user) {
        updateUser(res.data.user);
      }
    } catch (err) {
      console.error('Failed to set wallpaper:', err);
      alert('Failed to set wallpaper');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearChat = async () => {
    if (!selectedUser) return;
    if (!window.confirm(`Clear chat with ${selectedUser.contact_name || selectedUser.username}? This cannot be undone.`)) return;
    try {
      await settingsAPI.clearChat(selectedUser.id);
      // Optimistic UI: clear last message for this user in list
      setConversations(prev => prev.map(c => {
        if (c.other_user_id === selectedUser.id) {
          return { ...c, last_message: null, last_message_time: null, last_message_type: 'text' };
        }
        return c;
      }));
      // Notify chat window to clear messages immediately
      window.dispatchEvent(new CustomEvent('chatCleared', { detail: { otherUserId: selectedUser.id } }));
    } catch (err) {
      console.error('Failed to clear chat:', err);
      alert('Failed to clear chat');
    }
  };

  const getProfileImage = () => {
    if (currentUser?.avatar_url) {
      const avatarUrl = currentUser.avatar_url.startsWith('/uploads') 
        ? `http://localhost:5001${currentUser.avatar_url}`
        : currentUser.avatar_url;
      
      return (
        <img 
          src={avatarUrl} 
          alt="Profile" 
          className="rounded-circle profile-image-clickable" 
          width="40" 
          height="40"
          style={{ objectFit: 'cover' }}
          onClick={() => setShowProfileImageUpload(true)}
          title="Click to update profile picture"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      );
    }
    
    return (
      <div 
        className="default-profile-image rounded-circle profile-image-clickable"
        style={{ width: '40px', height: '40px', fontSize: '16px' }}
        onClick={() => setShowProfileImageUpload(true)}
        title="Click to update profile picture"
      >
        <i className="fas fa-user"></i>
      </div>
    );
  };

  return (
    <div className="sidebar h-100 d-flex flex-column">
      {/* Header */}
      <div className="sidebar-header p-3 border-bottom bg-light">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="d-flex align-items-center">
            <div className="me-2 position-relative">
              {getProfileImage()}
              <div 
                className="d-none default-profile-image rounded-circle profile-image-clickable"
                style={{ width: '40px', height: '40px', fontSize: '16px' }}
                onClick={() => setShowProfileImageUpload(true)}
                title="Click to update profile picture"
              >
                <i className="fas fa-user"></i>
              </div>
            </div>
            <div>
              <h6 className="mb-0 fw-bold">{currentUser?.username}</h6>
              <small className="text-muted">{currentUser?.phone_number}</small>
            </div>
          </div>
          <div className="d-flex gap-2">
            <Button variant="outline-success" size="sm" onClick={() => setShowAddContact(true)} title="Add Contact">
              <i className="fas fa-user-plus"></i>
            </Button>
            <Dropdown align="end">
              <Dropdown.Toggle variant="outline-secondary" size="sm" title="Settings" className="d-flex align-items-center justify-content-center">
                <i className="fas fa-cog"></i>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => document.getElementById('wallpaperFileInput')?.click()}>
                  <i className="fas fa-image me-2"></i>
                  Set Wallpaper
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleClearChat()} disabled={!selectedUser}>
                  <i className="fas fa-trash-alt me-2"></i>
                  Clear Chat {selectedUser ? `(${selectedUser.contact_name || selectedUser.username})` : ''}
                </Dropdown.Item>
                <Dropdown.Item onClick={() => setShowProfileImageUpload(true)}>
                  <i className="fas fa-user-circle me-2"></i>
                  Profile
                </Dropdown.Item>
                <Dropdown.Divider />
                <Dropdown.Item onClick={handleLogout} className="text-danger">
                  <i className="fas fa-sign-out-alt me-2"></i>
                  Logout
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
            {/* Hidden file input for wallpaper */}
            <input id="wallpaperFileInput" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleWallpaperChange} />
          </div>
        </div>

        {/* Search */}
        <InputGroup>
          <InputGroup.Text>
            <i className="fas fa-search text-muted"></i>
          </InputGroup.Text>
          <Form.Control type="text" placeholder="Search users..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
        </InputGroup>
      </div>

      {/* Users List */}
      <div className="sidebar-content flex-grow-1 overflow-auto">
        {loading ? (
          <div className="text-center p-4">
            <Spinner animation="border" variant="success" />
            <p className="mt-2 text-muted">Loading users...</p>
          </div>
        ) : error ? (
          <Alert variant="danger" className="m-3">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        ) : filteredContacts.length === 0 ? (
          <div className="text-center p-4">
            <i className="fas fa-address-book fa-2x text-muted mb-2"></i>
            <p className="text-muted mb-3">
              {searchTerm ? 'No contacts found' : 'No contacts yet'}
            </p>
            {!searchTerm && contacts.length === 0 && (
              <Button variant="success" size="sm" onClick={() => setShowAddContact(true)}>
                <i className="fas fa-user-plus me-2"></i>
                Add Contact
              </Button>
            )}
          </div>
        ) : (
          <ListGroup variant="flush">
            {filteredContacts.map((contact) => {
              const isOnline = onlineUsers.has(contact.id);
              const isSelected = selectedUser?.id === contact.id;
              
              return (
                <ListGroup.Item key={contact.id} action active={isSelected} onClick={() => onUserSelect(contact)} className={`user-item ${isSelected ? 'selected' : ''}`}>
                  <div className="d-flex align-items-center">
                    <div className="position-relative me-3">
                      {contact.avatar_url ? (
                        <img 
                          src={contact.avatar_url.startsWith('/uploads') 
                            ? `http://localhost:5001${contact.avatar_url}`
                            : contact.avatar_url
                          } 
                          alt={contact.username} 
                          className="rounded-circle" 
                          width="50" 
                          height="50"
                          style={{ objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className={`default-profile-image rounded-circle ${contact.avatar_url ? 'd-none' : ''}`}
                        style={{ width: '50px', height: '50px', fontSize: '20px' }}
                      >
                        <i className="fas fa-user"></i>
                      </div>
                    </div>
                    
                    <div className="flex-grow-1 min-width-0">
                      <div className="d-flex justify-content-between align-items-start">
                        <h6 className="mb-1 fw-bold text-truncate">
                          {contact.contact_name || contact.username}
                        </h6>
                        <small className="text-muted">
                          {contact.last_message_time ? (
                            formatLastMessageTime(contact.last_message_time)
                          ) : isOnline ? (
                            <span className="text-success">
                              <i className="fas fa-circle me-1" style={{ fontSize: '8px' }}></i>
                              Online
                            </span>
                          ) : (
                            formatLastSeen(contact.last_seen)
                          )}
                        </small>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <p className="mb-0 text-muted small text-truncate" style={{ maxWidth: '70%' }}>
                          {contact.last_message ? (
                            <span className={contact.last_message_sender_id === currentUser?.id ? 'text-muted' : 'fw-bold'}>
                              {contact.last_message_sender_id === currentUser?.id && '✓ '}
                              {formatLastMessage(contact)}
                            </span>
                          ) : (
                            <span className="text-muted fst-italic">Tap to start messaging</span>
                          )}
                        </p>
                        {isOnline && (
                          <span className="text-success">
                            <i className="fas fa-circle" style={{ fontSize: '8px' }}></i>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </ListGroup.Item>
              );
            })}
          </ListGroup>
        )}
      </div>

      {/* Add Contact Modal */}
      <AddContact
        show={showAddContact}
        onHide={() => setShowAddContact(false)}
        onContactAdded={handleContactAdded}
      />

      {/* Profile Image Upload Modal */}
      <ProfileImageUpload
        show={showProfileImageUpload}
        onHide={() => setShowProfileImageUpload(false)}
        currentUser={currentUser}
        onImageUpdate={handleImageUpdate}
      />
    </div>
  );
};

export default Sidebar;