import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import axios from 'axios';
import {
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Modal,
  Row,
  Table,
} from 'react-bootstrap';
import { useToasts } from 'react-toast-notifications';
import AdminSideBar from '../../components/AdminSideBar';
import HeaderAdministrateur from '../../components/HeaderAdministrateur';
import Spinner from '../../components/Spinner';
import { listUsers } from '../../actions/userActions';

const AdminControlleursScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { addToast } = useToasts();

  const userLogin = useSelector((state) => state.userLogin);
  const { userInfo } = userLogin;

  const userList = useSelector((state) => state.userList);
  const { users = [], loading } = userList;

  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  // Form state for new controller
  const [civilite, setCivilite] = useState('Monsieur');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cni, setCni] = useState('');
  const [mdp, setMdp] = useState('12345678');

  useEffect(() => {
    if (userInfo && userInfo.isAdmin) {
      dispatch(listUsers());
    } else {
      navigate('/login');
    }
  }, [userInfo, dispatch, navigate]);

  const controllers = (users || []).filter(
    (u) =>
      u.isController ||
      u.isControlleur ||
      u.isControleur1 ||
      u.isControleur2
  );

  const nonControllers = (users || []).filter(
    (u) =>
      !u.isController &&
      !u.isControlleur &&
      !u.isControleur1 &&
      !u.isControleur2 &&
      !u.isAdmin
  );

  const filteredControllers = controllers.filter((c) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.nom && c.nom.toLowerCase().includes(q)) ||
      (c.prenom && c.prenom.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.cni && c.cni.toLowerCase().includes(q))
    );
  });

  const handleToggleController = async (targetUser, enable) => {
    try {
      setTogglingId(targetUser._id);
      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
      };
      await axios.put(
        `/api/users/${targetUser._id}`,
        { isController: enable },
        config
      );
      addToast(
        enable
          ? `${targetUser.prenom} ${targetUser.nom} habilité comme Contrôleur EHC.`
          : `Habilitation Contrôleur retirée pour ${targetUser.prenom} ${targetUser.nom}.`,
        { appearance: 'success', autoDismiss: true }
      );
      dispatch(listUsers());
    } catch (err) {
      addToast(
        err.response?.data?.message || 'Erreur lors de la mise à jour du rôle',
        { appearance: 'error', autoDismiss: true }
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateController = async (e) => {
    e.preventDefault();
    if (!prenom.trim() || !nom.trim() || !email.trim() || !mdp.trim()) {
      addToast('Veuillez remplir tous les champs obligatoires.', {
        appearance: 'warning',
        autoDismiss: true,
      });
      return;
    }

    try {
      setSubmitting(true);
      const { data: created } = await axios.post('/api/users/register', {
        civilite,
        prenom: prenom.trim(),
        nom: nom.trim(),
        email: email.trim(),
        phone: phone.trim() || '0600000000',
        cni: (cni.trim() || `CTRL${Date.now().toString().slice(-5)}`).toUpperCase(),
        mdp: mdp.trim(),
        dateNaissance: '01.01.1990',
        lieuNaissance: 'Rabat',
        adresse: 'Siège EHC',
        ville: 'Rabat',
        codePostale: '10000',
      });

      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
      };
      await axios.put(
        `/api/users/${created._id}`,
        { isController: true },
        config
      );

      addToast('Compte Contrôleur créé et habilité avec succès !', {
        appearance: 'success',
        autoDismiss: true,
      });
      setShowCreateModal(false);
      setPrenom('');
      setNom('');
      setEmail('');
      setPhone('');
      setCni('');
      setMdp('12345678');
      dispatch(listUsers());
    } catch (err) {
      addToast(
        err.response?.data?.message || 'Erreur lors de la création du contrôleur',
        { appearance: 'error', autoDismiss: true }
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F8FAFC' }}>
      <AdminSideBar />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <HeaderAdministrateur title='GESTION DES CONTRÔLEURS EHC' />

        <Container fluid className='p-4' style={{ maxWidth: '1400px' }}>
          {/* KPI HEADER */}
          <Row className='g-3 mb-4'>
            <Col md={4}>
              <Card className='border-0 shadow-sm h-100' style={{ borderRadius: '14px' }}>
                <Card.Body className='d-flex align-items-center gap-3'>
                  <div
                    className='rounded-3 d-flex align-items-center justify-content-center'
                    style={{ width: '50px', height: '50px', background: '#FEF3C7', color: '#D97706', fontSize: '20px' }}
                  >
                    <i className='fas fa-user-shield'></i>
                  </div>
                  <div>
                    <div className='text-muted small fw-bold text-uppercase'>Contrôleurs Actifs</div>
                    <div className='fs-3 fw-bold text-dark'>{controllers.length}</div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className='border-0 shadow-sm h-100' style={{ borderRadius: '14px' }}>
                <Card.Body className='d-flex align-items-center gap-3'>
                  <div
                    className='rounded-3 d-flex align-items-center justify-content-center'
                    style={{ width: '50px', height: '50px', background: '#DBEAFE', color: '#2563EB', fontSize: '20px' }}
                  >
                    <i className='fas fa-users'></i>
                  </div>
                  <div>
                    <div className='text-muted small fw-bold text-uppercase'>Total Comptes Plateforme</div>
                    <div className='fs-3 fw-bold text-dark'>{(users || []).length}</div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4} className='d-flex align-items-center justify-content-md-end'>
              <Button
                variant='primary'
                className='fw-bold px-4 py-2 shadow-sm'
                style={{ borderRadius: '10px', background: '#1D4ED8', border: 'none' }}
                onClick={() => setShowCreateModal(true)}
              >
                <i className='fas fa-user-plus me-2'></i> Ajouter un Contrôleur EHC
              </Button>
            </Col>
          </Row>

          {/* CONTROLLERS LIST */}
          <Card className='border-0 shadow-sm mb-4' style={{ borderRadius: '16px' }}>
            <Card.Header className='bg-white py-3 px-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2'>
              <div>
                <h5 className='fw-bold mb-0 text-dark'>
                  <i className='fas fa-shield-alt text-warning me-2'></i>
                  Membres de la Commission de Contrôle (Niveaux 1, 2 &amp; 3)
                </h5>
                <small className='text-muted'>
                  Personnels habilités à auditer les pièces justificatives et sceller les PV de présélection.
                </small>
              </div>
              <Form.Control
                type='text'
                placeholder='Rechercher un contrôleur (nom, email, CNI)...'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ maxWidth: '320px', borderRadius: '10px' }}
              />
            </Card.Header>
            <Card.Body className='p-0'>
              {loading ? (
                <div className='p-5 text-center'>
                  <Spinner size={100} />
                </div>
              ) : filteredControllers.length === 0 ? (
                <div className='p-5 text-center text-muted'>
                  <i className='fas fa-user-shield fa-2x mb-2 opacity-50'></i>
                  <p className='mb-0'>Aucun contrôleur trouvé.</p>
                </div>
              ) : (
                <div className='table-responsive'>
                  <Table hover className='mb-0 align-middle'>
                    <thead style={{ background: '#F8FAFC' }}>
                      <tr className='small text-uppercase text-muted'>
                        <th className='px-4 py-3'>Contrôleur</th>
                        <th className='py-3'>Email</th>
                        <th className='py-3'>CNI</th>
                        <th className='py-3'>Téléphone</th>
                        <th className='py-3'>Statut</th>
                        <th className='px-4 py-3 text-end'>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredControllers.map((ctrl) => (
                        <tr key={ctrl._id}>
                          <td className='px-4 py-3 fw-bold text-dark'>
                            {ctrl.civilite || ''} {ctrl.prenom} {ctrl.nom}
                          </td>
                          <td className='py-3 text-muted'>{ctrl.email}</td>
                          <td className='py-3'>
                            <span className='badge bg-light text-dark border font-monospace'>
                              {ctrl.cni || '-'}
                            </span>
                          </td>
                          <td className='py-3 text-muted'>{ctrl.phone || '-'}</td>
                          <td className='py-3'>
                            <Badge bg='success' className='px-2 py-1'>
                              <i className='fas fa-check-circle me-1'></i> Habilitation Active
                            </Badge>
                          </td>
                          <td className='px-4 py-3 text-end'>
                            <Button
                              variant='outline-danger'
                              size='sm'
                              disabled={togglingId === ctrl._id}
                              onClick={() => handleToggleController(ctrl, false)}
                            >
                              <i className='fas fa-user-slash me-1'></i> Révoquer
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>

          {/* PROMOTE EXISTING USER */}
          {nonControllers.length > 0 && (
            <Card className='border-0 shadow-sm' style={{ borderRadius: '16px' }}>
              <Card.Header className='bg-white py-3 px-4 border-bottom'>
                <h6 className='fw-bold mb-0 text-dark'>
                  <i className='fas fa-user-check text-primary me-2'></i>
                  Promouvoir un compte existant en Contrôleur EHC
                </h6>
              </Card.Header>
              <Card.Body className='p-0'>
                <div className='table-responsive' style={{ maxHeight: '320px' }}>
                  <Table hover className='mb-0 align-middle'>
                    <tbody>
                      {nonControllers.slice(0, 15).map((u) => (
                        <tr key={u._id}>
                          <td className='px-4 py-2 fw-semibold text-dark'>
                            {u.prenom} {u.nom}
                          </td>
                          <td className='py-2 text-muted small'>{u.email}</td>
                          <td className='py-2'>
                            <Badge bg={u.isMaitreOuvrage ? 'info' : 'secondary'}>
                              {u.isMaitreOuvrage ? 'Recruteur RH' : 'Candidat'}
                            </Badge>
                          </td>
                          <td className='px-4 py-2 text-end'>
                            <Button
                              variant='outline-primary'
                              size='sm'
                              disabled={togglingId === u._id}
                              onClick={() => handleToggleController(u, true)}
                            >
                              <i className='fas fa-plus-circle me-1'></i> Nommer Contrôleur
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>
          )}
        </Container>
      </div>

      {/* MODAL CREATE CONTROLLER */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className='fw-bold fs-5'>
            <i className='fas fa-user-shield text-warning me-2'></i>
            Nouveau Membre Contrôleur EHC
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateController}>
          <Modal.Body className='p-4'>
            <Row className='g-3'>
              <Col md={4}>
                <Form.Label className='small fw-bold'>Civilité</Form.Label>
                <Form.Select value={civilite} onChange={(e) => setCivilite(e.target.value)}>
                  <option value='Monsieur'>Monsieur</option>
                  <option value='Madame'>Madame</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className='small fw-bold'>Prénom *</Form.Label>
                <Form.Control value={prenom} onChange={(e) => setPrenom(e.target.value)} required />
              </Col>
              <Col md={4}>
                <Form.Label className='small fw-bold'>Nom *</Form.Label>
                <Form.Control value={nom} onChange={(e) => setNom(e.target.value)} required />
              </Col>
              <Col md={12}>
                <Form.Label className='small fw-bold'>Adresse Email *</Form.Label>
                <Form.Control
                  type='email'
                  placeholder='ex: controleur.ehc@ehcgroupe.ma'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Col>
              <Col md={6}>
                <Form.Label className='small fw-bold'>CNI</Form.Label>
                <Form.Control
                  placeholder='Ex: AB123456'
                  value={cni}
                  onChange={(e) => setCni(e.target.value)}
                />
              </Col>
              <Col md={6}>
                <Form.Label className='small fw-bold'>Téléphone</Form.Label>
                <Form.Control
                  placeholder='Ex: 0612345678'
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </Col>
              <Col md={12}>
                <Form.Label className='small fw-bold'>Mot de passe initial *</Form.Label>
                <Form.Control
                  type='text'
                  value={mdp}
                  onChange={(e) => setMdp(e.target.value)}
                  required
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant='secondary' onClick={() => setShowCreateModal(false)}>
              Annuler
            </Button>
            <Button type='submit' variant='primary' disabled={submitting}>
              {submitting ? 'Création...' : 'Créer le Contrôleur'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminControlleursScreen;
