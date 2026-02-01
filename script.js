// State management
const state = {
    cpf: '',
    selectedName: '',
    selectedDate: '',
    selectedMother: '',
    email: '',
    apiData: null,
    fakeNames: [],
    fakeDates: [],
    fakeMothers: []
};

// Step management
const steps = ['cpf', 'name', 'date', 'mother', 'email', 'success'];
let currentStepIndex = 0;

// Format CPF input
document.addEventListener('DOMContentLoaded', function() {
    const cpfInput = document.getElementById('cpf');
    if (cpfInput) {
        cpfInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 11) value = value.slice(0, 11);
            
            if (value.length <= 3) {
                e.target.value = value;
            } else if (value.length <= 6) {
                e.target.value = value.slice(0, 3) + '.' + value.slice(3);
            } else if (value.length <= 9) {
                e.target.value = value.slice(0, 3) + '.' + value.slice(3, 6) + '.' + value.slice(6);
            } else {
                e.target.value = value.slice(0, 3) + '.' + value.slice(3, 6) + '.' + value.slice(6, 9) + '-' + value.slice(9);
            }
        });
    }
});

// Shuffle array
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Generate fake names - garantindo que não repitam
function generateFakeNames(realName) {
    const fullFakeNames = [
        'MAURICIO SUZIGAN',
        'BRUNO HENRIQUE MOREIRA',
        'CARLOS SANTOS SILVA',
        'FERNANDO OLIVEIRA COSTA',
        'JOAO PEREIRA GOMES',
        'PEDRO MACHADO CUNHA',
        'MARCOS CARVALHO MENDES',
        'ROBERTO ALVES FERREIRA',
        'ANTONIO LIMA SOUZA',
        'JOSE RIBEIRO NUNES',
        'PAULO MARTINS DIAS',
        'RAFAEL CASTRO PINTO',
        'LUCAS ROCHA BARBOSA',
        'GUSTAVO FREITAS LOPES'
    ];
    
    const availableNames = fullFakeNames.filter(name => name !== realName.toUpperCase());
    const shuffled = shuffleArray(availableNames);
    const fakes = [shuffled[0], shuffled[1]];
    const allNames = [...fakes, realName.toUpperCase()];
    return shuffleArray(allNames);
}

// Generate fake dates - garantindo que não repitam
function generateFakeDates(realDate) {
    const fakeDatesPool = [];
    const years = [1950, 1952, 1955, 1958, 1960, 1963, 1965, 1968, 1970, 1973, 1975, 1978, 1980, 1983, 1985, 1988, 1990];
    
    for (let i = 0; i < 20; i++) {
        const day = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
        const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
        const year = years[Math.floor(Math.random() * years.length)];
        const date = `${day}/${month}/${year}`;
        if (!fakeDatesPool.includes(date) && date !== realDate) {
            fakeDatesPool.push(date);
        }
    }
    
    const fakes = [fakeDatesPool[0], fakeDatesPool[1]];
    const allDates = [...fakes, realDate];
    return shuffleArray(allDates);
}

// Generate fake mother names - garantindo que não repitam
function generateFakeMothers(realMother) {
    const fullFakeMotherNames = [
        'OLIVIA SUZIGAN',
        'APARECIDA MACHADO CUNHA',
        'IVONE CARVALHO MENDES',
        'MARIA SILVA SANTOS',
        'JOANA OLIVEIRA COSTA',
        'SANDRA LOPES FERREIRA',
        'PATRICIA ALVES SOUZA',
        'LUCIA RIBEIRO NUNES',
        'ANA MARTINS DIAS',
        'ROSA CASTRO PINTO',
        'HELENA ROCHA BARBOSA',
        'TEREZA FREITAS LOPES',
        'FRANCISCA LIMA PEREIRA',
        'MARLENE GOMES SILVA'
    ];
    
    const availableNames = fullFakeMotherNames.filter(name => name !== realMother.toUpperCase());
    const shuffled = shuffleArray(availableNames);
    const fakes = [shuffled[0], shuffled[1]];
    const allMothers = [...fakes, realMother.toUpperCase()];
    return shuffleArray(allMothers);
}

// Fetch data from API
async function fetchCPFData(cpf) {
    try {
        const cleanCpf = cpf.replace(/\D/g, '');
        const apiUrl = `https://searchapi.dnnl.live/consulta?token_api=5717&cpf=${cleanCpf}`;
        
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error('Erro ao consultar CPF');
        }
        
        const data = await response.json();
        
        if (!data.dados || data.dados.length === 0) {
            throw new Error('CPF não encontrado');
        }
        
        const pessoa = data.dados[0];
        
        if (!pessoa.NOME || !pessoa.NASC || !pessoa.NOME_MAE) {
            throw new Error('Dados incompletos retornados pela API');
        }
        
        return {
            nome: pessoa.NOME.toUpperCase(),
            data_nascimento: pessoa.NASC,
            nome_mae: pessoa.NOME_MAE.toUpperCase()
        };
    } catch (error) {
        console.error('Erro ao consultar API:', error);
        throw error;
    }
}

// Show error message
function showError(stepId, message) {
    // Remove existing error
    hideError(stepId);
    
    // Create error element
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.id = `error-${stepId}`;
    errorDiv.textContent = message;
    
    // Find the options group or form group
    const step = document.getElementById(`step-${stepId}`);
    const optionsGroup = step.querySelector('.options-group');
    const buttonGroup = step.querySelector('.button-group');
    
    if (optionsGroup && buttonGroup) {
        buttonGroup.parentNode.insertBefore(errorDiv, buttonGroup);
    }
}

// Hide error message
function hideError(stepId) {
    const existingError = document.getElementById(`error-${stepId}`);
    if (existingError) {
        existingError.remove();
    }
}

// Delay function
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Navigate to next step
async function nextStep(currentStep) {
    if (currentStep === 'cpf') {
        const cpfInput = document.getElementById('cpf').value;
        
        if (!cpfInput || cpfInput.replace(/\D/g, '').length !== 11) {
            alert('Por favor, digite um CPF válido');
            return;
        }
        
        const btn = document.querySelector('#step-cpf .btn-primary');
        
        try {
            btn.disabled = true;
            btn.textContent = 'Consultando...';
            
            // Fetch data from API
            state.apiData = await fetchCPFData(cpfInput);
            state.cpf = cpfInput;
            
            // Delay de 2 segundos para parecer mais profissional
            await delay(2000);
            
            // Generate fake options
            state.fakeNames = generateFakeNames(state.apiData.nome);
            state.fakeDates = generateFakeDates(state.apiData.data_nascimento);
            state.fakeMothers = generateFakeMothers(state.apiData.nome_mae);
            
            // Populate name options
            const namesContainer = document.getElementById('names-container');
            namesContainer.innerHTML = '';
            state.fakeNames.forEach((name, index) => {
                const div = document.createElement('div');
                div.className = 'option';
                div.innerHTML = `
                    <input type="radio" id="name-${index}" name="name" value="${name}">
                    <label for="name-${index}">${name}</label>
                `;
                const radio = div.querySelector('input');
                const label = div.querySelector('label');
                
                // Função para selecionar este radio
                const selectThis = () => {
                    radio.checked = true;
                    state.selectedName = radio.value;
                    hideError('name');
                    // Remover classe selected de todos e adicionar neste
                    namesContainer.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
                    div.classList.add('selected');
                };
                
                // Adicionar eventos em múltiplos elementos
                div.addEventListener('click', selectThis);
                radio.addEventListener('change', selectThis);
                namesContainer.appendChild(div);
            });
            
            // Populate date options
            const datesContainer = document.getElementById('dates-container');
            datesContainer.innerHTML = '';
            state.fakeDates.forEach((date, index) => {
                const div = document.createElement('div');
                div.className = 'option';
                div.innerHTML = `
                    <input type="radio" id="date-${index}" name="date" value="${date}">
                    <label for="date-${index}">${date}</label>
                `;
                const radio = div.querySelector('input');
                const label = div.querySelector('label');
                
                // Função para selecionar este radio
                const selectThis = () => {
                    radio.checked = true;
                    state.selectedDate = radio.value;
                    hideError('date');
                    // Remover classe selected de todos e adicionar neste
                    datesContainer.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
                    div.classList.add('selected');
                };
                
                // Adicionar eventos em múltiplos elementos
                div.addEventListener('click', selectThis);
                radio.addEventListener('change', selectThis);
                datesContainer.appendChild(div);
            });
            
            // Populate mother options
            const mothersContainer = document.getElementById('mothers-container');
            mothersContainer.innerHTML = '';
            state.fakeMothers.forEach((mother, index) => {
                const div = document.createElement('div');
                div.className = 'option';
                div.innerHTML = `
                    <input type="radio" id="mother-${index}" name="mother" value="${mother}">
                    <label for="mother-${index}">${mother}</label>
                `;
                const radio = div.querySelector('input');
                const label = div.querySelector('label');
                
                // Função para selecionar este radio
                const selectThis = () => {
                    radio.checked = true;
                    state.selectedMother = radio.value;
                    hideError('mother');
                    // Remover classe selected de todos e adicionar neste
                    mothersContainer.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
                    div.classList.add('selected');
                };
                
                // Adicionar eventos em múltiplos elementos
                div.addEventListener('click', selectThis);
                radio.addEventListener('change', selectThis);
                mothersContainer.appendChild(div);
            });
            
            document.getElementById('display-cpf').textContent = cpfInput;
            
            goToStep(1);
            
            btn.disabled = false;
            btn.textContent = 'Continuar';
        } catch (error) {
            btn.disabled = false;
            btn.textContent = 'Continuar';
            alert('Erro ao consultar CPF. Verifique o número e tente novamente.');
        }
    } else if (currentStep === 'name') {
        if (!state.selectedName) {
            showError('name', 'Selecione uma opção para continuar.');
            return;
        }
        
        const btn = document.querySelector('#step-name .btn-primary');
        btn.disabled = true;
        btn.textContent = 'Verificando...';
        
        // Delay de 2 segundos
        await delay(2000);
        
        // Verificar se o nome selecionado é o correto
        if (state.selectedName !== state.apiData.nome) {
            btn.disabled = false;
            btn.textContent = 'Confirmar';
            showError('name', 'Nome incorreto. Tente novamente.');
            return;
        }
        
        btn.disabled = false;
        btn.textContent = 'Confirmar';
        hideError('name');
        goToStep(2);
        
    } else if (currentStep === 'date') {
        if (!state.selectedDate) {
            showError('date', 'Selecione uma opção para continuar.');
            return;
        }
        
        const btn = document.querySelector('#step-date .btn-primary');
        btn.disabled = true;
        btn.textContent = 'Verificando...';
        
        // Delay de 2 segundos
        await delay(2000);
        
        // Verificar se a data selecionada é a correta
        if (state.selectedDate !== state.apiData.data_nascimento) {
            btn.disabled = false;
            btn.textContent = 'Confirmar';
            showError('date', 'Data de nascimento incorreta. Tente novamente.');
            return;
        }
        
        btn.disabled = false;
        btn.textContent = 'Confirmar';
        hideError('date');
        goToStep(3);
        
    } else if (currentStep === 'mother') {
        if (!state.selectedMother) {
            showError('mother', 'Selecione uma opção para continuar.');
            return;
        }
        
        const btn = document.querySelector('#step-mother .btn-primary');
        btn.disabled = true;
        btn.textContent = 'Verificando...';
        
        // Delay de 2 segundos
        await delay(2000);
        
        // Verificar se o nome da mãe selecionado é o correto
        if (state.selectedMother !== state.apiData.nome_mae) {
            btn.disabled = false;
            btn.textContent = 'Confirmar';
            showError('mother', 'Nome da mãe incorreto. Tente novamente.');
            return;
        }
        
        btn.disabled = false;
        btn.textContent = 'Confirmar';
        hideError('mother');
        goToStep(4);
        
    } else if (currentStep === 'email') {
        const emailInput = document.getElementById('email').value;
        
        if (!emailInput || !isValidEmail(emailInput)) {
            alert('Por favor, digite um e-mail válido');
            return;
        }
        
        const btn = document.querySelector('#step-email .btn-primary');
        btn.disabled = true;
        btn.textContent = 'Enviando...';
        
        // Delay de 2 segundos
        await delay(2000);
        
        state.email = emailInput;
        
        // Salvar dados no localStorage (formato esperado pelo Next.js)
        const userData = {
            cpf: state.cpf,
            nome: state.selectedName,
            data_nascimento: state.selectedDate,
            dataNascimento: state.selectedDate,
            nome_mae: state.selectedMother,
            email: state.email
        };
        // Salvar dataNascimento separadamente para compatibilidade
        localStorage.setItem('dataNascimento', state.selectedDate);
        localStorage.setItem('birthDate', state.selectedDate);
        localStorage.setItem('userData', JSON.stringify(userData));
        localStorage.setItem('usuarioLogado', JSON.stringify(userData));
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('userBasicData', JSON.stringify(userData));
        
        // Log all collected data
        console.log('Dados coletados:', userData);
        
        btn.disabled = false;
        btn.textContent = 'Continuar';
        
        // Redirecionar para saiba-mais
        window.location.href = '/saiba-mais';
    }
}

// Validate email
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Go to specific step
function goToStep(stepIndex) {
    steps.forEach((step, index) => {
        const element = document.getElementById(`step-${step}`);
        if (element) {
            element.classList.remove('active');
        }
    });
    
    const currentStep = steps[stepIndex];
    const element = document.getElementById(`step-${currentStep}`);
    if (element) {
        element.classList.add('active');
    }
    
    currentStepIndex = stepIndex;
    window.scrollTo(0, 0);
}

// Go to previous step
function previousStep() {
    if (currentStepIndex > 0) {
        goToStep(currentStepIndex - 1);
    }
}

// Reset form
function resetForm() {
    state.cpf = '';
    state.selectedName = '';
    state.selectedDate = '';
    state.selectedMother = '';
    state.email = '';
    state.apiData = null;
    
    document.getElementById('cpf').value = '';
    document.getElementById('email').value = '';
    document.querySelectorAll('input[type="radio"]').forEach(radio => {
        radio.checked = false;
    });
    
    goToStep(0);
}
