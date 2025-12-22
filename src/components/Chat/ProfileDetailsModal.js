import React, { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';
import { usersAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const ProfileDetailsModal = ({ show, onHide }) => {
  const { user: currentUser, updateUser } = useAuth();
  const [formData, setFormData] = useState({ username: '', phoneNumber: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (show && currentUser) {
      setFormData({
        username: currentUser.username || '',
        phoneNumber: currentUser.phone_number || '',
        email: currentUser.email || ''
      });
      setError(null);
      setValidationErrors({});
    }
  }, [show, currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const applyServerErrors = (errorsArr) => {
    if (!Array.isArray(errorsArr)) return;
    const fieldErrors = {};
    errorsArr.forEach(err => {
      if (err.param) fieldErrors[err.param] = err.msg || 'Invalid value';
    });
    setValidationErrors(fieldErrors);
  };

  const validate = () => {
    const errs = {};
    if (!formData.username.trim()) {
      errs.username = 'Username is required';
    } else if (formData.username.trim().length < 3) {
      errs.username = 'Username must be at least 3 characters';
    }
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Email is invalid';
    }
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      setError(null);
      const res = await usersAPI.updateProfile({ username: formData.username.trim(), email: formData.email.trim() || null });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      onHide();
    } catch (e) {
      const serverErrors = e.response?.data?.errors;
      if (serverErrors) {
        applyServerErrors(serverErrors);
      }
      setError(e.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Profile Details</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && (
          <Alert variant="danger" className="mb-3">
            <i className="fas fa-exclamation-circle me-2"></i>
            {error}
          </Alert>
        )}
        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Username</Form.Label>
            <Form.Control
              name="username"
              type="text"
              value={formData.username}
              onChange={handleChange}
              isInvalid={!!validationErrors.username}
              disabled={saving}
              placeholder="Enter your name"
            />
            <Form.Control.Feedback type="invalid">
              {validationErrors.username}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Mobile Number</Form.Label>
            <Form.Control
              name="phoneNumber"
              type="tel"
              value={formData.phoneNumber}
              disabled
              plaintext={false}
              readOnly
            />
            <Form.Text className="text-muted">Phone number cannot be changed.</Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              isInvalid={!!validationErrors.email}
              disabled={saving}
              placeholder="Enter your email (optional)"
            />
            <Form.Control.Feedback type="invalid">
              {validationErrors.email}
            </Form.Control.Feedback>
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={saving}>
          Close
        </Button>
        <Button variant="success" onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Spinner as="span" animation="border" size="sm" className="me-2" />
              Saving...
            </>
          ) : (
            <>
              <i className="fas fa-save me-2"></i>
              Save Changes
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ProfileDetailsModal;