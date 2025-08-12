import React, { useState, useEffect } from 'react';
import { ListGroup, Form, InputGroup, Badge, Spinner, Alert, Button } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { contactsAPI } from '../../services/api';
import AddContact from './AddContact';
import ProfileImageUpload from './ProfileImageUpload';
import moment from 'moment';

const Sidebar = ({ selectedUser, onUserSelect }) => {
  const [contacts, setContacts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showProfileImageUpload, setShowProfileImageUpload] = useState(false);
  
  const { user: currentUser, logout } = useAuth();
  const { onlineUsers } = useSocket();

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setLoading(true);
        const response = await contactsAPI.getContacts();
        setContacts(response.data.contacts);
        setError(null);
      } catch (error) {
        console.error('Error fetching contacts:', error);
        setError('Failed to load contacts');
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();
  }, []);

  const filteredContacts = contacts.filter(contact =>
    contact.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (contact.contact_name && contact.contact_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (contact.phone_number && contact.phone_number.includes(searchTerm))
  );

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

  const handleImageUpdate = (updatedUser) => {
    // The user context is already updated in the ProfileImageUpload component
    // This callback can be used for any additional actions if needed
    console.log('Profile image updated:', updatedUser);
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
            <Button variant="outline-danger" size="sm" onClick={handleLogout} title="Logout">
              <i className="fas fa-sign-out-alt"></i>
            </Button>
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
            {!searchTerm && (
              <Button variant="success" size="sm" onClick={() => setShowAddContact(true)}>
                <i className="fas fa-user-plus me-2"></i>
                Add Your First Contact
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
                          {isOnline ? (
                            <span className="text-success">
                              <i className="fas fa-circle me-1" style={{ fontSize: '8px' }}></i>
                              Online
                            </span>
                          ) : (
                            formatLastSeen(contact.last_seen)
                          )}
                        </small>
                      </div>
                      <p className="mb-0 text-muted small text-truncate">
                        {contact.phone_number}
                      </p>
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