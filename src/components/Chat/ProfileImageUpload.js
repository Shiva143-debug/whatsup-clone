import React, { useState, useRef } from 'react';
import { Modal, Button, Alert, Spinner } from 'react-bootstrap';
import { usersAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const ProfileImageUpload = ({ show, onHide, currentUser, onImageUpdate }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const { updateUser } = useAuth();

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please select a valid image file (JPEG, PNG, or GIF)');
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }

      setSelectedFile(file);
      setError(null);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select an image first');
      return;
    }

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const response = await usersAPI.updateAvatar(formData);
      
      // Update the user context with new avatar URL
      const updatedUser = {
        ...currentUser,
        avatar_url: response.data.user.avatar_url
      };
      
      updateUser(updatedUser);
      
      // Call the callback to update parent component
      if (onImageUpdate) {
        onImageUpdate(updatedUser);
      }

      // Close modal and reset state
      handleClose();
    } catch (error) {
      console.error('Error uploading avatar:', error);
      setError(error.response?.data?.error || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    try {
      setUploading(true);
      setError(null);

      await usersAPI.removeAvatar();
      
      // Update the user context with null avatar URL
      const updatedUser = {
        ...currentUser,
        avatar_url: null
      };
      
      updateUser(updatedUser);
      
      // Call the callback to update parent component
      if (onImageUpdate) {
        onImageUpdate(updatedUser);
      }

      // Close modal and reset state
      handleClose();
    } catch (error) {
      console.error('Error removing avatar:', error);
      setError(error.response?.data?.error || 'Failed to remove image');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreview(null);
    setError(null);
    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onHide();
  };

  const getDefaultAvatar = () => {
    return (
      <div 
        className="d-flex align-items-center justify-content-center bg-secondary text-white rounded-circle"
        style={{ width: '150px', height: '150px', fontSize: '48px' }}
      >
        <i className="fas fa-user"></i>
      </div>
    );
  };

  const getCurrentAvatar = () => {
    if (currentUser?.avatar_url) {
      const avatarUrl = currentUser.avatar_url.startsWith('/uploads') 
        ? `http://localhost:5001${currentUser.avatar_url}`
        : currentUser.avatar_url;
      
      return (
        <img 
          src={avatarUrl} 
          alt="Current Profile" 
          className="rounded-circle"
          style={{ width: '150px', height: '150px', objectFit: 'cover' }}
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      );
    }
    return getDefaultAvatar();
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Update Profile Picture</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && (
          <Alert variant="danger" className="mb-3">
            <i className="fas fa-exclamation-circle me-2"></i>
            {error}
          </Alert>
        )}

        <div className="text-center mb-4">
          <div className="mb-3">
            <h6>Current Profile Picture</h6>
            <div className="d-flex justify-content-center">
              {getCurrentAvatar()}
              {getDefaultAvatar()}
            </div>
          </div>

          {preview && (
            <div className="mb-3">
              <h6>New Profile Picture Preview</h6>
              <img 
                src={preview} 
                alt="Preview" 
                className="rounded-circle"
                style={{ width: '150px', height: '150px', objectFit: 'cover' }}
              />
            </div>
          )}
        </div>

        <div className="mb-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="form-control"
            disabled={uploading}
          />
          <small className="text-muted">
            Supported formats: JPEG, PNG, GIF. Maximum size: 5MB
          </small>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <div className="d-flex justify-content-between w-100">
          <div>
            {currentUser?.avatar_url && (
              <Button 
                variant="outline-danger" 
                onClick={handleRemoveImage}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Spinner as="span" animation="border" size="sm" className="me-2" />
                    Removing...
                  </>
                ) : (
                  <>
                    <i className="fas fa-trash me-2"></i>
                    Remove Picture
                  </>
                )}
              </Button>
            )}
          </div>
          <div>
            <Button variant="secondary" onClick={handleClose} disabled={uploading}>
              Cancel
            </Button>
            <Button 
              variant="success" 
              onClick={handleUpload} 
              disabled={!selectedFile || uploading}
              className="ms-2"
            >
              {uploading ? (
                <>
                  <Spinner as="span" animation="border" size="sm" className="me-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <i className="fas fa-upload me-2"></i>
                  Upload Picture
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal.Footer>
    </Modal>
  );
};

export default ProfileImageUpload;