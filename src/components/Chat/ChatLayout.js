import React, { useState } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import Sidebar from './Sidebar';
import ChatWindow from './ChatWindow';

const ChatLayout = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [showSidebar, setShowSidebar] = useState(true);

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    // On mobile, hide sidebar when user is selected
    if (window.innerWidth < 768) {
      setShowSidebar(false);
    }
  };

  const handleBackToSidebar = () => {
    setShowSidebar(true);
    setSelectedUser(null);
  };

  return (
    <Container fluid className="chat-layout p-0 vh-100">
      <Row className="g-0 h-100">
        {/* Sidebar */}
        <Col  xs={12}  md={4}  lg={3}  className={`sidebar-col ${showSidebar ? 'd-block' : 'd-none d-md-block'}`} >
          <Card className="h-100 rounded-0 border-end">
            <Sidebar  selectedUser={selectedUser}  onUserSelect={handleUserSelect} />
          </Card>
        </Col>

        {/* Chat Window */}
        <Col  xs={12}  md={8}  lg={9}  className={`chat-col ${!showSidebar || selectedUser ? 'd-block' : 'd-none d-md-block'}`}>
          <Card className="h-100 rounded-0">
            {/* Mobile back button */}
            {selectedUser && (
              <div className="d-md-none">
                <button className="btn btn-link text-success p-2" onClick={handleBackToSidebar}>
                  <i className="fas fa-arrow-left me-2"></i>
                  Back to chats
                </button>
              </div>
            )}
            
            <ChatWindow selectedUser={selectedUser} />
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ChatLayout;